// The Big Bang film: the first thing a new visitor sees. About 38 seconds, seven scenes, always with the real time of the universe running along at
// the bottom (the times are NASA and ESA/Planck: inflation, 3 minutes, 380,000 years, the first stars after 100 to 200 million years). What is drawn
// freely (the colours, the sizes, the shortened dark time) is said in the line under the picture. The script is docs/urknall-intro-drehbuch.md.
//
// One canvas of its own over the first screen (hero.js shows it before the Earth, once, and keeps "bbfilm" in the storage). Everything is made of
// glowing points drawn by shaders: a phone gets fewer points, no smoothing, and a lower pixel ratio. The sound is made here with Web Audio
// (a drone, noise, the flash, bells for the first stars); a browser allows it only after a tap, so the film starts without it and the first tap
// brings it in (the sound follows the picture: it is steered by the film time, not scheduled).
import * as THREE from "three";
import { memWatch } from "./memlog.js";

// The last flight (through a field of galaxies to ours and down to the Sun) is built but switched off: it was judged too artificial. The film
// ends with the web of gas, then the first screen. GALAXY_END = true brings the flight back (FILM_LENGTH must then be 45).
const GALAXY_END = false;
export const FILM_LENGTH = GALAXY_END ? 45 : 48;

const TEXT = {
  en: {
    scenes: [
      "13.8 billion years ago, everything was in a single point.",
      "In a tiny fraction of a second, space grew.",
      "It was hotter than the inside of any star.",
      "After 380,000 years the universe became transparent. We still see that light today.",
      "Then it grew dark. Gravity gathered the gas.",
      "Then the first stars ignited.",
      "And from them came everything you see.",
      "One of them is our Milky Way. And in it: our Sun.",
    ],
    note: "A picture, not a photo. The times are from NASA and ESA. The colours and the length of the dark time are artistic.",
    skip: "Skip ›",
    next: "Continue ›",
    drag: "Drag to turn",
    soundOn: "Sound on",
    soundOff: "Sound off",
    tap: "Tap for sound",
    time: "Time",
    temp: "Temperature",
    grow: "Space swells up in a flash",
    point: "Everything there is, in one point",
    split: "fractions of a second",
    start: "the very beginning",
    units: { s: "s", sec: "seconds", min: "minutes", hours: "hours", days: "days", years: "years", myr: "million years", gyr: "billion years" },
  },
  de: {
    scenes: [
      "Vor 13,8 Milliarden Jahren war alles in einem Punkt.",
      "In einem winzigen Bruchteil einer Sekunde wuchs der Raum.",
      "Es war heißer als im Innern jeder Sonne.",
      "Nach 380.000 Jahren wurde das Universum durchsichtig. Dieses Licht sehen wir noch heute.",
      "Dann wurde es dunkel. Die Schwerkraft sammelte das Gas.",
      "Dann zündeten die ersten Sterne.",
      "Und aus ihnen wurde alles, was du siehst.",
      "Eine davon ist unsere Milchstraße. Darin: unsere Sonne.",
    ],
    note: "Eine Darstellung, kein Foto. Die Zeiten stammen von NASA und ESA, die Farben und die Länge der dunklen Zeit sind künstlerisch.",
    skip: "Überspringen ›",
    next: "Weiter ›",
    drag: "Ziehen zum Drehen",
    soundOn: "Ton an",
    soundOff: "Ton aus",
    tap: "Tippen für Ton",
    time: "Zeit",
    temp: "Temperatur",
    grow: "Der Raum bläht sich blitzschnell auf",
    point: "Alles, was es gibt, in einem Punkt",
    split: "Bruchteile einer Sekunde",
    start: "ganz am Anfang",
    units: { s: "s", sec: "Sekunden", min: "Minuten", hours: "Stunden", days: "Tage", years: "Jahre", myr: "Millionen Jahre", gyr: "Milliarden Jahre" },
  },
};

// the scenes: [from, to] in film seconds
const SCENES = [
  [0.2, 3.8],
  [4.2, 9.8],
  [10.2, 15.6],
  [16.8, 22.8],
  [23.2, 27.6],
  [28.2, 33.6],
  [34.2, GALAXY_END ? 36.6 : 45],
  ...(GALAXY_END ? [[38.4, 43.8]] : []),
];
// film time -> log10 of the time since the Big Bang in seconds (the clock at the bottom runs along the real times)
const CLOCK = [
  [0, -43],
  [4, -36],
  [10, -32],
  [15.2, 2.26], // 3 minutes: the first atomic nuclei are made
  [16.4, 13.079], // 380,000 years
  [23, 13.08],
  [28, 15.5], // the first stars: 100 to 200 million years
  [34, 15.9],
  [45, 17.64], // today
  [48, 17.64],
];
// film time -> log10 of the temperature in kelvin (the Planck epoch about 10^32, the end of inflation and the heating after it about 10^27, three
// minutes about 10^9, the freed light 3000 K, the first stars about 60 K, today 2.7 K)
const HEAT = [
  [0, 32],
  [4, 30],
  [9.8, 27],
  [10.4, 27],
  [15.2, 9],
  [16.4, 3.48],
  [23, 3.1],
  [28, 1.8],
  [34, 1.6],
  [45, 0.43],
  [48, 0.43],
];
export function heatAt(t) {
  let i = 0;
  while (i < HEAT.length - 2 && t > HEAT[i + 1][0]) i++;
  const [t0, l0] = HEAT[i];
  const [t1, l1] = HEAT[i + 1];
  return l0 + (l1 - l0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
}
export function heatLabel(L, lang = "de") {
  if (L >= 5) return `10${sup(Math.round(L))} K`;
  const k = 10 ** L;
  const f = k < 10 ? 1 : k < 100 ? 0 : -2;
  const v = f >= 0 ? k.toLocaleString(lang === "de" ? "de-DE" : "en-US", { minimumFractionDigits: f, maximumFractionDigits: f }) : (Math.round(k / 100) * 100).toLocaleString(lang === "de" ? "de-DE" : "en-US");
  return `${v} K`;
}
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
export function clockAt(t) {
  let i = 0;
  while (i < CLOCK.length - 2 && t > CLOCK[i + 1][0]) i++;
  const [t0, l0] = CLOCK[i];
  const [t1, l1] = CLOCK[i + 1];
  return l0 + (l1 - l0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
}
export function clockLabel(L, lang = "de") {
  const u = (TEXT[lang] ?? TEXT.en).units;
  const num = (x) => Math.round(x).toLocaleString(lang === "de" ? "de-DE" : "en-US");
  if (L < -1) return (TEXT[lang] ?? TEXT.en)[L < -40 ? "start" : "split"];
  if (L < 0) return `${num(10 ** L * 10) / 10} ${u.s}`;
  const s = 10 ** L;
  if (s < 90) return `${num(s)} ${u.sec}`;
  if (s < 5400) return `${num(s / 60)} ${u.min}`;
  if (s < 172800) return `${num(s / 3600)} ${u.hours}`;
  const years = s / 3.156e7;
  if (years < 1) return `${num(s / 86400)} ${u.days}`;
  if (years < 1e6) return `${num(years >= 1e4 ? Math.round(years / 1e3) * 1e3 : years)} ${u.years}`;
  if (years < 1e9) return `${num(years / 1e6)} ${u.myr}`;
  return `${(years / 1e9).toLocaleString(lang === "de" ? "de-DE" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${u.gyr}`;
}

const mulberry32 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

const POINT_FRAG = `
  precision highp float;
  varying vec3 vC; varying float vA;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = dot(p, p) * 4.0;
    float a = exp(-d * 3.2) * vA;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vC, a);
  }`;
const pointMat = (vertex, uniforms) =>
  new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: POINT_FRAG, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });

// 1. the inflation: a ball of glowing points that swells until it is round the camera
const INF_VERT = `
  attribute vec3 aDir; attribute float aU; attribute vec3 aCol; attribute float aSize; attribute float aDel;
  uniform float uE, uPx, uAlpha;
  varying vec3 vC; varying float vA;
  void main() {
    float f = clamp((uE - aDel) / 6.0, 0.0, 1.0);
    float R = 0.25 * pow(70.0, 1.0 - pow(1.0 - f, 2.6));
    vec3 p = aDir * R * (0.2 + 0.8 * aU);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = aCol; vA = uAlpha * step(0.0, uE - aDel) * smoothstep(0.0, 0.25, uE - aDel);
    gl_PointSize = clamp(aSize * uPx * (9.0 / max(-mv.z, 0.2)), 1.0, 70.0);
    gl_Position = projectionMatrix * mv;
  }`;
// 2. the hot plasma: points streaming past the camera (it flies through them)
// 1b. the debris of the bang: fast points that shoot out of the origin, some of them past the camera
const DEB_VERT = `
  attribute vec3 aDir; attribute float aU; attribute vec3 aCol; attribute float aSize; attribute float aDel;
  uniform float uE, uPx, uAlpha;
  varying vec3 vC; varying float vA;
  void main() {
    float e = max(0.0, uE - aDel);
    vec3 p = aDir * (3.0 + 46.0 * aU * aU) * (1.0 - exp(-e * 2.1));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = aCol; vA = uAlpha * step(0.0, uE - aDel) * step(0.0, -mv.z) * smoothstep(0.1, 1.4, -mv.z) * smoothstep(0.0, 0.2, uE - aDel);
    gl_PointSize = clamp(aSize * uPx * (22.0 / max(-mv.z, 0.2)), 1.5, 120.0);
    gl_Position = projectionMatrix * mv;
  }`;
// 2. the hot plasma: points streaming past the camera (it flies through them)
const PLA_VERT = `
  attribute vec3 aPos; attribute vec3 aCol; attribute float aSize, aPhase;
  uniform float uTravel, uL, uPx, uAlpha, uT, uCool, uHaze;
  varying vec3 vC; varying float vA;
  // the colour of the heat: almost white, then yellow, orange, dark red (artistic, but in the order in which hot gas cools)
  vec3 heatCol(float c) {
    vec3 h = mix(vec3(1.0, 0.97, 0.9), vec3(1.0, 0.78, 0.25), smoothstep(0.0, 0.32, c));
    h = mix(h, vec3(1.0, 0.4, 0.06), smoothstep(0.3, 0.65, c));
    return mix(h, vec3(0.78, 0.12, 0.03), smoothstep(0.65, 1.0, c));
  }
  void main() {
    vec3 p = aPos;
    p.z = -mod(aPos.z + uTravel, uL);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float tw = 0.75 + 0.25 * sin(uT * 6.0 + aPhase * 40.0);
    float lum = max(aCol.r, max(aCol.g, aCol.b));
    vC = mix(aCol, heatCol(clamp(uCool + (aPhase - 0.5) * 0.3, 0.0, 1.0)) * lum, 0.85); vA = uAlpha * tw * smoothstep(uL, uL * 0.8, -p.z) * smoothstep(0.0, 1.5, -p.z);
    gl_PointSize = clamp(aSize * uPx * (7.0 / max(-mv.z, 0.2)), 1.0, 60.0);
    gl_Position = projectionMatrix * mv;
    // the shimmer: the picture wavers like the air over a hot road
    vec2 n = gl_Position.xy / max(gl_Position.w, 0.001);
    gl_Position.x += (sin(n.y * 17.0 - uT * 8.0) + 0.5 * sin(n.y * 41.0 - uT * 13.0)) * 0.022 * uHaze * gl_Position.w;
    gl_Position.y += sin(n.x * 13.0 + uT * 6.3) * 0.012 * uHaze * gl_Position.w;
  }`;
// 3. the freed light: a shell of pale points flying outwards
const LIG_VERT = `
  attribute vec3 aDir; attribute float aU; attribute float aSize;
  uniform float uR, uPx, uAlpha;
  varying vec3 vC; varying float vA;
  void main() {
    vec3 p = aDir * uR * (0.45 + 0.55 * aU);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = mix(vec3(0.75, 0.88, 1.0), vec3(1.0), aU);
    vA = uAlpha * smoothstep(60.0, 8.0, length(p)) * step(0.0, -mv.z + 0.5);
    gl_PointSize = clamp(aSize * uPx * (6.0 / max(-mv.z, 0.2)), 1.0, 40.0);
    gl_Position = projectionMatrix * mv;
  }`;
// 4. the cosmic web: threads and knots of gas; the first stars ignite on them, one after the other
const WEB_VERT = `
  attribute vec3 aCol; attribute float aSize, aStarAt, aHub;
  uniform float uT, uPx, uBase, uGal, uFade;
  varying vec3 vC; varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float age = uT - aStarAt;
    float isStar = step(aStarAt, 100.0);
    float lit = step(0.0, age) * smoothstep(0.0, 0.25, age) * isStar;
    float born = step(34.9, aStarAt) * isStar; // (a late star: a brighter, bigger birth, so that it is seen from far away)
    float flare = 1.0 + (3.0 + 3.0 * born) * exp(-max(age, 0.0) * 1.6);
    vec3 base = mix(aCol, vec3(1.0, 0.82, 0.55), uGal * aHub);
    vC = mix(base, vec3(0.62, 0.8, 1.0), lit);
    vA = min(1.6, uBase * (0.9 + 1.2 * aHub * uGal) + lit * 0.9 * flare) * uFade;
    gl_PointSize = clamp(aSize * (1.0 + lit * (2.2 + (3.0 + 5.0 * born) * exp(-max(age, 0.0) * 1.6))) * uPx * (16.0 / max(-mv.z, 0.2)), 1.0, 80.0);
    gl_Position = projectionMatrix * mv;
  }`;
// 2b. the fire fog of the hot plasma: clouds and wisps made of noise on the whole picture, glowing red and orange with dark dust between them,
// in two layers that come towards the viewer (artistic, like the photos of glowing nebulae)
const FIRE_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect, uAmt, uCool, uOpen;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 5; k++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    q.x += sin(q.y * 26.0 - uT * 8.0) * 0.004; // the hot air wavers
    vec3 col = vec3(0.0);
    // the whole fog turns slowly round the middle, faster near it (a swirl)
    float r = length(q);
    float turn = 0.35 * sin(uT * 0.5) / (1.0 + r * 4.0) + uT * 0.035;
    q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    for (int l = 0; l < 2; l++) {
      float ph = fract(uT * 0.17 + float(l) * 0.5); // each layer grows from far to near, fades, and starts again elsewhere
      float w = sin(ph * 3.14159);
      vec2 p = q * mix(7.0, 2.3, ph) + vec2(float(l) * 7.3 + floor(uT * 0.17 + float(l) * 0.5) * 3.1, 2.0);
      vec2 warp = vec2(fbm(p + uT * 0.34), fbm(p + 5.2 - uT * 0.27));
      vec2 curl = vec2(fbm(p * 2.1 + warp * 2.0 + vec2(0.0, uT * 0.55)), fbm(p * 2.1 - warp * 2.0 - vec2(uT * 0.47, 0.0)));
      float n = fbm(p + warp * 2.0 + curl * 0.9);
      float dust = smoothstep(0.42, 0.68, fbm(p * 2.4 + curl * 1.8 + 9.1));
      float cloud = smoothstep(0.34, 0.82, n);
      // two nets of thin glowing threads, a coarse and a very fine one
      float wisp = pow(1.0 - abs(fbm(p * 2.6 + curl * 2.6) * 2.0 - 1.0), 9.0) * smoothstep(0.38, 0.72, n);
      float hair = pow(1.0 - abs(noise(p * 11.0 + curl * 9.0 + uT * 0.8) * 2.0 - 1.0), 6.0) * smoothstep(0.45, 0.75, n);
      vec3 c = mix(vec3(0.32, 0.02, 0.01), vec3(0.95, 0.22, 0.02), smoothstep(0.42, 0.68, n));
      c = mix(c, vec3(1.0, 0.55, 0.08), smoothstep(0.62, 0.86, n) * (1.0 - 0.6 * uCool));
      vec3 hot = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.42, 0.1), uCool);
      float grain = 0.82 + 0.36 * noise(p * 23.0 - curl * 6.0);
      col += w * (c * cloud * grain * (1.0 - 0.78 * dust) + hot * (wisp * 0.8 + hair * 0.35));
    }
    col *= mix(0.45, 1.0, smoothstep(0.1, 0.34, vUv.y)); // (darker behind the text)
    col *= uAmt;
    if (uOpen > 0.0) {
      // the fog tears open from the middle: the light is free. A ragged edge runs outwards, black behind it, a blue-white ring on it
      float ang = atan(q.y, q.x);
      float rag = (fbm(vec2(ang * 2.6, uT * 0.6)) + fbm(vec2(ang * 2.6 + 6.2831 * 2.6, uT * 0.6)) - 0.94) * 0.16;
      float rr = length(q) + rag * min(1.0, uOpen * 3.0);
      float edge = uOpen * (0.5 * length(vec2(uAspect, 1.0)) + 0.1); // (to just beyond the corners, on a tall and on a wide screen)
      float d = rr - edge;
      col *= smoothstep(-0.05, 0.05, d);
      float fade = 1.0 - smoothstep(0.72, 1.0, uOpen);
      col += vec3(1.0, 0.75, 0.4) * exp(-pow((d - 0.05) / 0.05, 2.0)) * 0.9 * fade; // the fire flares at the rim
      col += vec3(0.7, 0.85, 1.0) * (exp(-pow(d / 0.014, 2.0)) * 1.4 + exp(-pow(d / 0.07, 2.0)) * 0.45) * fade * smoothstep(0.0, 0.06, uOpen);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;
// 5. the young galaxies in the knots of the web: blue gas (soft puffs from a made-up picture), dense clusters of young stars and a few bright
// ones with a cross of rays (artistic, after artists' pictures of early galaxies)
const NEB_VERT = `
  attribute vec3 aCol; attribute float aSize, aAt, aSeed;
  uniform float uT, uH, uMax, uA;
  varying vec3 vC; varying float vA, vSeed;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = -mv.z;
    vA = uA * smoothstep(0.0, 3.0, uT - aAt) * smoothstep(2.0, 9.0, dist);
    vC = aCol; vSeed = aSeed;
    gl_PointSize = vA > 0.004 ? min(uMax, aSize * uH * 0.5 * projectionMatrix[1][1] / max(dist, 0.5)) : 0.0;
    gl_Position = vA > 0.004 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const NEB_FRAG = `
  precision mediump float;
  uniform sampler2D uMap; uniform highp float uT;
  varying vec3 vC; varying float vA, vSeed;
  void main() {
    float an = vSeed * 6.2831 + uT * 0.04 * (vSeed - 0.5);
    vec2 q = mat2(cos(an), sin(an), -sin(an), cos(an)) * (gl_PointCoord - 0.5);
    if (dot(q, q) > 0.25) discard;
    vec2 cell = vec2(step(0.5, fract(vSeed * 7.0)), step(0.5, fract(vSeed * 13.0)));
    float d = texture2D(uMap, (q + 0.5 + cell) * 0.5).r;
    gl_FragColor = vec4(vC * d * vA, 1.0);
  }`;
const GLINT_VERT = `
  attribute vec3 aCol; attribute float aSize, aAt;
  uniform float uT, uH, uMax, uA;
  varying vec3 vC; varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float age = uT - aAt;
    vA = uA * step(0.0, age) * smoothstep(0.0, 0.3, age) * smoothstep(1.0, 5.0, -mv.z);
    vC = aCol;
    gl_PointSize = clamp(aSize * (1.0 + 1.4 * exp(-max(age, 0.0) * 1.5)) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 3.0, uMax);
    gl_Position = projectionMatrix * mv;
  }`;
const GLINT_FRAG = `
  precision mediump float;
  varying vec3 vC; varying float vA;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float r = length(q);
    float core = exp(-r * r / 0.004) + 0.35 * exp(-r * r / 0.035);
    float rays = (exp(-abs(q.x) / 0.008) * exp(-abs(q.y) / 0.14) + exp(-abs(q.y) / 0.008) * exp(-abs(q.x) / 0.14)) * 0.8;
    float v = (core + rays) * smoothstep(0.5, 0.35, r);
    gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.6) * v * vA, 1.0);
  }`;
// four soft, ragged puffs of gas in one picture (2 x 2), made from noise
function cloudTexture() {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S * 2;
  const g = c.getContext("2d");
  const img = g.createImageData(S * 2, S * 2);
  const r = mulberry32(90125);
  const grid = Float32Array.from({ length: 64 * 64 }, () => r());
  const at = (x, y) => grid[((y & 63) << 6) | (x & 63)];
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
  };
  const fbm = (x, y) => {
    let v = 0, a = 0.5;
    for (let k = 0; k < 5; k++, a *= 0.5, x *= 2.03, y *= 2.03) v += a * noise(x, y);
    return v;
  };
  for (let y = 0; y < S * 2; y++) {
    for (let x = 0; x < S * 2; x++) {
      const u = (x % S) / S - 0.5, w = (y % S) / S - 0.5;
      const ox = (x < S ? 0 : 17) + (y < S ? 0 : 31);
      const wx = fbm(u * 5 + ox, w * 5), wy = fbm(u * 5 + ox + 9, w * 5 + 4);
      const n = fbm(u * 6 + wx * 3 + ox, w * 6 + wy * 3);
      const rad = Math.hypot(u, w) * 2 + (wx - 0.5) * 0.7;
      const fall = Math.max(0, 1 - rad);
      const v = Math.max(0, n - 0.3) * 2.4 * fall * fall * (1.6 - 0.6 * fall);
      const i = (y * S * 2 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, v * 255);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  return tex;
}
// 3b. the freed light: thin streaks that fly in all directions, many of them right past the camera
const RAY_VERT = `
  attribute vec4 aRay; attribute float aEnd;
  uniform float uE, uA;
  varying vec3 vC; varying float vA;
  void main() {
    // aRay: angle, distance from the line of sight, start, speed
    float z = -46.0 + mod(aRay.z * 47.0 + uE * aRay.w, 47.0);
    float len = 1.0 + aRay.w * 0.16;
    vec3 p = vec3(cos(aRay.x) * aRay.y, sin(aRay.x) * aRay.y, z - aEnd * len);
    vec3 col = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.82, 0.45), smoothstep(0.8, 3.6, uE));
    vC = mix(col, vec3(1.0, 0.45, 0.25), smoothstep(3.4, 5.8, uE) * fract(aRay.z * 9.0)); // (the light gets redder as space stretches)
    vA = uA * (1.0 - aEnd) * smoothstep(-46.0, -30.0, z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const RAY_FRAG = `
  precision mediump float;
  varying vec3 vC; varying float vA;
  void main() { gl_FragColor = vec4(vC * vA, 1.0); }`;
// 3c and 4b. light on the whole picture (artistic): rings of light running outwards, then the "baby picture" of the universe (the speckled
// pattern that satellites such as Planck still measure in this light, in the usual false colours), and later the first great star, which
// lights up and bursts into a coloured shell
const FX_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 4; k++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(q);
    vec2 dir = q / max(r, 1e-4);
    vec3 col = vec3(0.0);
    if (uT > 16.4 && uT < 21.5) {
      // three rings, blue-white, then yellow, then reddish
      for (int k = 0; k < 3; k++) {
        float e = uT - 16.7 - float(k) * 0.75;
        if (e <= 0.0) continue;
        float rad = 0.05 + e * 0.27;
        float w = 0.014 + e * 0.018;
        float n = fbm(dir * 4.0 + float(k) * 7.0 + r * 9.0 - uT * 0.6);
        float d = (r - rad + (n - 0.47) * 0.09) / w;
        vec3 c = k == 0 ? vec3(0.65, 0.78, 1.0) : k == 1 ? vec3(1.0, 0.82, 0.38) : vec3(0.95, 0.32, 0.36);
        float fade = smoothstep(0.0, 0.25, e) * (1.0 - smoothstep(1.4, 2.9, e));
        col += c * (exp(-d * d) * (0.45 + 1.1 * n) + exp(-d * d * 0.12) * 0.16) * fade;
      }
    }
    if (uT > 19.3 && uT < 23.4) {
      float amt = smoothstep(19.4, 20.4, uT) * (1.0 - smoothstep(22.4, 23.3, uT));
      float a = min(0.47 * uAspect, 0.66) * (0.9 + 0.1 * smoothstep(19.4, 22.8, uT));
      vec2 el = (q - vec2(0.0, 0.06)) / vec2(a, a * 0.52);
      float m = dot(el, el);
      if (m < 1.15) {
        // the sphere of the sky unrolled into an oval: finer towards the rim
        vec2 u = vec2(el.x / sqrt(max(1.0 - el.y * el.y * 0.8, 0.2)), el.y) * vec2(2.0, 1.04);
        float n = fbm(u * 7.0 + 3.0) * 0.55 + noise(u * 24.0) * 0.27 + noise(u * 51.0 + 9.0) * 0.18;
        float v = clamp((n - 0.5) * 3.4 + 0.5, 0.0, 1.0);
        vec3 c = mix(vec3(0.02, 0.08, 0.5), vec3(0.1, 0.55, 0.85), smoothstep(0.05, 0.35, v));
        c = mix(c, vec3(0.55, 0.85, 0.55), smoothstep(0.35, 0.52, v));
        c = mix(c, vec3(1.0, 0.75, 0.2), smoothstep(0.52, 0.68, v));
        c = mix(c, vec3(0.8, 0.12, 0.04), smoothstep(0.72, 0.95, v));
        col += c * amt * (1.0 - smoothstep(0.96, 1.04, m)) * 0.92;
      }
      col += vec3(0.5, 0.65, 1.0) * exp(-pow((sqrt(m) - 1.02) / 0.05, 2.0)) * 0.35 * amt;
    }
    if (uT > 28.0 && uT < 33.0) {
      float born = smoothstep(28.1, 28.9, uT);
      float gone = 1.0 - smoothstep(31.0, 32.8, uT);
      float boom = max(0.0, uT - 29.7);
      float ang = atan(q.y, q.x);
      // the star: a hot core, a soft halo and fine rays
      float core = exp(-r * r / (0.00035 * (0.4 + born))) * 1.4 + exp(-r / 0.035) * 0.55;
      float ray = pow(noise(dir * 23.0 + uT * 0.5), 3.0) * 1.6 + pow(noise(dir * 61.0 - uT * 0.3), 4.0);
      float cross = exp(-abs(q.y) / 0.0022) * exp(-abs(q.x) / 0.16) + exp(-abs(q.x) / 0.0022) * exp(-abs(q.y) / 0.12);
      col += vec3(0.82, 0.88, 1.0) * born * (core + cross * 0.8 + ray * exp(-r / 0.09) * 0.45) * (1.0 - smoothstep(29.8, 31.6, uT));
      if (boom > 0.0) {
        // the shell of the burst: violet inside, gold on the edge, red streamers outside
        float rad = 0.04 + 0.2 * pow(boom, 0.72);
        float n = fbm(dir * 3.2 + r * 12.0 - boom * 0.9);
        float d = (r - rad * (1.0 + (fbm(dir * 2.1 + 4.0) - 0.47) * 0.35)) / (0.018 + boom * 0.012);
        float grow = smoothstep(0.0, 0.2, boom) * gone;
        vec3 shell = mix(vec3(0.75, 0.6, 1.0), vec3(1.0, 0.86, 0.45), smoothstep(-1.0, 0.8, d + (n - 0.5) * 3.0));
        col += shell * exp(-d * d) * (0.35 + 1.5 * n) * grow;
        col += vec3(0.32, 0.36, 0.85) * (1.0 - smoothstep(-1.5, 0.3, d)) * (0.12 + 0.3 * n) * grow * (1.0 - smoothstep(0.3, 2.0, boom));
        float out1 = exp(-max(d, 0.0) * 0.35) * smoothstep(0.0, 1.2, d);
        col += vec3(0.75, 0.1, 0.22) * out1 * (0.25 + pow(noise(dir * 34.0), 3.0) * 1.8) * grow * 0.8;
      }
    }
    col *= mix(0.4, 1.0, smoothstep(0.1, 0.3, vUv.y)); // (darker behind the text)
    gl_FragColor = vec4(col, 1.0);
  }`;
// the glow of the first point, the fog of the plasma and the flash of the freed light, drawn on the whole picture
const GLOW_VERT = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const GLOW_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uGlow, uRad, uFlash, uAspect, uRingT, uRingA, uCore, uCoreA;
  uniform vec3 uCol;
  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    float d = length(q);
    float g = uGlow * exp(-(d * d) / max(uRad * uRad, 1e-5));
    float rings = 0.0;
    for (int k = 0; k < 3; k++) {
      float ph = fract(uRingT * 0.32 + float(k) / 3.0);
      float r = 0.02 + ph * 0.5;
      float w = 0.0035 + ph * 0.004;
      rings += exp(-pow((d - r) / w, 2.0)) * (1.0 - ph) * (1.0 - ph);
    }
    vec3 c = uCol * g + vec3(uFlash) + vec3(1.0, 0.78, 0.5) * rings * uRingA;
    gl_FragColor = vec4(c, 1.0);
    // the first point: a small core with a sharp edge, very bright, and a soft shine close round it
    gl_FragColor.rgb += vec3(1.0, 0.98, 0.94) * uCoreA * (smoothstep(uCore + 0.0016, uCore - 0.0016, d) * 1.2 + exp(-max(d - uCore, 0.0) / 0.012) * 0.45);
  }`;

export function playBigBang({ lang = "de", onEnd = null, reduced = false } = {}) {
  const tx = TEXT[lang] ?? TEXT.en;
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const dev = /[?&]dev(&|$)/.test(location.search);

  // ---- the page
  const css = document.createElement("style");
  css.textContent = `
    .bb-film{position:fixed;inset:0;z-index:100000;background:#000;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;opacity:1;transition:opacity .9s ease}
    .bb-film.bb-out{opacity:0}
    .bb-film.bb-calm>*{opacity:0!important;animation:none!important;transition:opacity 1.6s ease!important}
    .bb-film.bb-calm.bb-out{transition:opacity 2.8s ease;pointer-events:none}
    .bb-film canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
    .bb-film button{font:inherit;color:#fff;background:rgba(20,26,40,.55);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:.5em 1em;cursor:pointer;backdrop-filter:blur(6px)}
    .bb-film button:hover{background:rgba(60,76,110,.7)}
    .bb-film{touch-action:none}
    .bb-drag{position:absolute;left:0;right:0;top:max(70px,calc(env(safe-area-inset-top) + 56px));text-align:center;font-size:14px;letter-spacing:.06em;color:#cfe3ff;text-shadow:0 0 12px #000;opacity:0;transition:opacity .8s;pointer-events:none}
    .bb-drag.bb-on{opacity:.9}
    .bb-skip.bb-next{border-color:#cfe3ff;background:rgba(120,160,220,.35)}
    .bb-skip{position:absolute;top:max(14px,env(safe-area-inset-top));right:14px;font-size:14px}
    .bb-sound{position:absolute;top:max(14px,env(safe-area-inset-top));left:14px;font-size:14px}
    .bb-sound.bb-pulse{animation:bbpulse 1.6s ease-in-out infinite}
    @keyframes bbpulse{50%{box-shadow:0 0 0 6px rgba(120,170,255,.25)}}
    .bb-text{position:absolute;left:0;right:0;bottom:calc(max(112px,env(safe-area-inset-bottom) + 106px));text-align:center;padding:0 7vw;font-size:clamp(19px,3.4vw,32px);line-height:1.35;font-weight:300;letter-spacing:.01em;text-shadow:0 2px 18px #000,0 0 3px #000;opacity:0;transition:opacity .7s ease;pointer-events:none}
    .bb-text.bb-on{opacity:1}
    .bb-time{position:absolute;left:0;right:0;bottom:calc(max(64px,env(safe-area-inset-bottom) + 58px));text-align:center;font-size:clamp(12px,1.8vw,15px);letter-spacing:.12em;text-transform:uppercase;color:rgba(200,215,255,.85);pointer-events:none;font-variant-numeric:tabular-nums}
    .bb-point{position:absolute;left:0;right:0;top:calc(50% + 46px);text-align:center;padding:0 8vw;font-size:clamp(13px,2.2vw,18px);letter-spacing:.05em;color:#ffe2b8;text-shadow:0 0 12px #000;opacity:0;pointer-events:none;transition:opacity .6s}
    .bb-grow{position:absolute;left:0;right:0;top:22%;text-align:center;font-size:clamp(15px,2.6vw,22px);letter-spacing:.06em;color:#ffe2b8;text-shadow:0 0 16px #000;opacity:0;pointer-events:none;font-variant-numeric:tabular-nums;transition:opacity .4s}
    .bb-grow b{display:block;font-size:clamp(34px,7vw,64px);font-weight:300;color:#fff;letter-spacing:0}
    .bb-time b{color:#fff;font-weight:600}
    .bb-bar{position:absolute;left:7vw;right:7vw;bottom:calc(max(54px,env(safe-area-inset-bottom) + 48px));height:2px;background:rgba(255,255,255,.14);pointer-events:none}
    .bb-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb36b,#cfe3ff)}
    .bb-note{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)));text-align:center;font-size:9px;letter-spacing:.02em;color:rgba(255,255,255,.28);padding:0 6vw;pointer-events:none}
  `;
  const root = document.createElement("div");
  root.className = "bb-film";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Big Bang");
  const canvas = document.createElement("canvas");
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "bb-skip";
  skip.textContent = tx.skip;
  const soundBtn = document.createElement("button");
  soundBtn.type = "button";
  soundBtn.className = "bb-sound";
  const text = document.createElement("div");
  text.className = "bb-text";
  text.setAttribute("aria-live", "polite");
  const timeEl = document.createElement("div");
  timeEl.className = "bb-time";
  const pointEl = document.createElement("div");
  pointEl.className = "bb-point";
  pointEl.textContent = tx.point;
  const grow = document.createElement("div");
  grow.className = "bb-grow";
  const bar = document.createElement("div");
  bar.className = "bb-bar";
  const barFill = document.createElement("i");
  bar.append(barFill);
  const note = document.createElement("div");
  note.className = "bb-note";
  note.textContent = tx.note;
  const dragEl = document.createElement("div");
  dragEl.className = "bb-drag";
  dragEl.textContent = tx.drag;
  root.append(canvas, skip, soundBtn, pointEl, grow, text, timeEl, bar, note, dragEl);
  document.head.append(css);
  document.body.append(root);

  // ---- the picture
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  } catch {
    css.remove();
    root.remove();
    queueMicrotask(() => onEnd?.("nogl"));
    return { close() {} };
  }
  const pixelRatio = Math.min(phone ? 1 : 2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  const px = { value: 1 };
  const T = { value: 0 };
  const rnd = mulberry32(138000000);
  const sphereDir = (v) => {
    const z = rnd() * 2 - 1;
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return v.set(r * Math.cos(a), r * Math.sin(a), z);
  };
  const V = new THREE.Vector3();

  // the glow layer (a triangle that covers the picture)
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const glowU = { uGlow: { value: 0 }, uRad: { value: 0.1 }, uFlash: { value: 0 }, uAspect: { value: 1 }, uRingT: { value: 0 }, uRingA: { value: 0 }, uCore: { value: 0 }, uCoreA: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) } };
  const glow = new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: glowU, depthTest: false, depthWrite: false }));
  glow.frustumCulled = false;
  glow.renderOrder = 0;
  scene.add(glow);

  const N_INF = phone ? 9000 : 40000;
  const infGeo = new THREE.BufferGeometry();
  {
    const dir = new Float32Array(N_INF * 3);
    const del = new Float32Array(N_INF);
    const u = new Float32Array(N_INF);
    const col = new Float32Array(N_INF * 3);
    const size = new Float32Array(N_INF);
    for (let i = 0; i < N_INF; i++) {
      sphereDir(V);
      dir.set([V.x, V.y, V.z], i * 3);
      u[i] = rnd();
      del[i] = Math.pow(rnd(), 1.6) * 2.4; // not all at once: the points come out over about two seconds
      const k = rnd();
      col.set([1, 0.82 + 0.18 * k, 0.5 + 0.5 * k * k], i * 3);
      size[i] = 1.2 + rnd() * rnd() * 5;
    }
    infGeo.setAttribute("aDel", new THREE.BufferAttribute(del, 1));
    infGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_INF * 3), 3));
    infGeo.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    infGeo.setAttribute("aU", new THREE.BufferAttribute(u, 1));
    infGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    infGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  }
  const infU = { uE: { value: 0 }, uPx: px, uAlpha: { value: 0.8 } };
  const inf = new THREE.Points(infGeo, pointMat(INF_VERT, infU));
  inf.frustumCulled = false;
  inf.renderOrder = 1;
  scene.add(inf);

  const N_DEB = phone ? 6000 : 22000;
  const debGeo = new THREE.BufferGeometry();
  {
    const dir = new Float32Array(N_DEB * 3);
    const del = new Float32Array(N_DEB);
    const u = new Float32Array(N_DEB);
    const col = new Float32Array(N_DEB * 3);
    const size = new Float32Array(N_DEB);
    for (let i = 0; i < N_DEB; i++) {
      sphereDir(V);
      dir.set([V.x, V.y, V.z], i * 3);
      u[i] = rnd();
      del[i] = Math.pow(rnd(), 1.4) * 2.8; // (they keep coming for almost three seconds)
      const k = rnd();
      col.set([1, 0.7 + 0.3 * k, 0.35 + 0.65 * k * k], i * 3);
      size[i] = 1.4 + rnd() * rnd() * 6;
    }
    debGeo.setAttribute("aDel", new THREE.BufferAttribute(del, 1));
    debGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_DEB * 3), 3));
    debGeo.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    debGeo.setAttribute("aU", new THREE.BufferAttribute(u, 1));
    debGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    debGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  }
  const debU = { uE: { value: 0 }, uPx: px, uAlpha: { value: 0 } };
  const deb = new THREE.Points(debGeo, pointMat(DEB_VERT, debU));
  deb.frustumCulled = false;
  deb.renderOrder = 2;
  deb.visible = false;
  scene.add(deb);

  const N_PLA = phone ? 3500 : 14000;
  const PLA_L = 36;
  const plaGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(N_PLA * 3);
    const col = new Float32Array(N_PLA * 3);
    const size = new Float32Array(N_PLA);
    const ph = new Float32Array(N_PLA);
    for (let i = 0; i < N_PLA; i++) {
      pos.set([(rnd() - 0.5) * 15, (rnd() - 0.5) * 10, rnd() * PLA_L], i * 3);
      const k = rnd();
      col.set([1, 0.45 + 0.5 * k, 0.12 + 0.55 * k * k], i * 3);
      size[i] = 2 + rnd() * rnd() * 7;
      ph[i] = rnd();
    }
    plaGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_PLA * 3), 3));
    plaGeo.setAttribute("aPos", new THREE.BufferAttribute(pos, 3));
    plaGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    plaGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    plaGeo.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
  }
  const plaU = { uTravel: { value: 0 }, uL: { value: PLA_L }, uPx: px, uAlpha: { value: 0 }, uT: T, uCool: { value: 0 }, uHaze: { value: 0 } };
  const pla = new THREE.Points(plaGeo, pointMat(PLA_VERT, plaU));
  pla.frustumCulled = false;
  pla.renderOrder = 2;
  scene.add(pla);

  // the glowing clouds of the hot plasma between the bright points: big, soft, orange to blue-white, the camera flies through them
  const fireU = { uT: T, uAspect: glowU.uAspect, uAmt: { value: 0 }, uCool: { value: 0 }, uOpen: { value: 0 } };
  const fire = new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: FIRE_FRAG, uniforms: fireU, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
  fire.frustumCulled = false;
  fire.renderOrder = 0.5;
  fire.visible = false;
  scene.add(fire);

  const fx = new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: FX_FRAG, uniforms: { uT: T, uAspect: glowU.uAspect }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
  fx.frustumCulled = false;
  fx.renderOrder = 5;
  fx.visible = false;
  scene.add(fx);
  const N_RAY = phone ? 650 : 1600;
  const rayGeo = new THREE.BufferGeometry();
  {
    const rr = mulberry32(380000);
    const ray = new Float32Array(N_RAY * 8);
    const end = new Float32Array(N_RAY * 2);
    for (let i = 0; i < N_RAY; i++) {
      const v = [rr() * 6.2831, 0.35 + Math.pow(rr(), 0.8) * 13, rr(), 9 + rr() * 26];
      ray.set(v, i * 8);
      ray.set(v, i * 8 + 4);
      end[i * 2 + 1] = 1;
    }
    rayGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_RAY * 6), 3));
    rayGeo.setAttribute("aRay", new THREE.BufferAttribute(ray, 4));
    rayGeo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
  }
  const rayU = { uE: { value: 0 }, uA: { value: 0 } };
  const rays = new THREE.LineSegments(rayGeo, new THREE.ShaderMaterial({ vertexShader: RAY_VERT, fragmentShader: RAY_FRAG, uniforms: rayU, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
  rays.frustumCulled = false;
  rays.renderOrder = 3;
  rays.visible = false;
  scene.add(rays);

  const N_CLOUD = phone ? 140 : 360;
  const cloudGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(N_CLOUD * 3);
    const col = new Float32Array(N_CLOUD * 3);
    const size = new Float32Array(N_CLOUD);
    const ph = new Float32Array(N_CLOUD);
    for (let i = 0; i < N_CLOUD; i++) {
      pos.set([(rnd() - 0.5) * 20, (rnd() - 0.5) * 13, rnd() * PLA_L], i * 3);
      const k = rnd();
      // red-orange, some magenta, some blue-white: hot gas of different temperatures
      const c = k < 0.55 ? [1, 0.35 + 0.3 * rnd(), 0.08] : k < 0.8 ? [0.9, 0.25, 0.55] : [0.55, 0.7, 1];
      col.set(c.map((x) => x * 0.42), i * 3);
      size[i] = 45 + rnd() * 90;
      ph[i] = rnd();
    }
    cloudGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_CLOUD * 3), 3));
    cloudGeo.setAttribute("aPos", new THREE.BufferAttribute(pos, 3));
    cloudGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    cloudGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    cloudGeo.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
  }
  const cloud = new THREE.Points(cloudGeo, pointMat(PLA_VERT.replace("aSize * uPx * (7.0", "aSize * 1.4 * uPx * (7.0").replace("1.0, 60.0", "1.0, 340.0"), plaU));
  cloud.frustumCulled = false;
  cloud.renderOrder = 1;
  scene.add(cloud);

  const N_LIG = phone ? 1200 : 6000;
  const ligGeo = new THREE.BufferGeometry();
  {
    const dir = new Float32Array(N_LIG * 3);
    const u = new Float32Array(N_LIG);
    const size = new Float32Array(N_LIG);
    for (let i = 0; i < N_LIG; i++) {
      sphereDir(V);
      dir.set([V.x, V.y, V.z], i * 3);
      u[i] = rnd();
      size[i] = 1 + rnd() * rnd() * 4;
    }
    ligGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_LIG * 3), 3));
    ligGeo.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    ligGeo.setAttribute("aU", new THREE.BufferAttribute(u, 1));
    ligGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  }
  const ligU = { uR: { value: 0 }, uPx: px, uAlpha: { value: 0 } };
  const lig = new THREE.Points(ligGeo, pointMat(LIG_VERT, ligU));
  lig.frustumCulled = false;
  lig.renderOrder = 3;
  scene.add(lig);

  // the web: knots (hubs) joined by threads
  const N_WEB = phone ? 4000 : 16000;
  const webGeo = new THREE.BufferGeometry();
  const starTimes = [];
  let webHubs = [];
  let webThreads = [];
  const hub0 = new THREE.Vector3();
  {
    const hubs = Array.from({ length: 15 }, () => sphereDir(new THREE.Vector3()).multiplyScalar(5 + rnd() * 19));
    hub0.copy(hubs[0]);
    const threads = [];
    webHubs = hubs;
    webThreads = threads;
    for (let i = 0; i < 24; i++) {
      const a = hubs[Math.floor(rnd() * hubs.length)];
      let b = hubs[Math.floor(rnd() * hubs.length)];
      if (b === a) b = hubs[(hubs.indexOf(a) + 1) % hubs.length];
      const mid = a.clone().lerp(b, 0.5).add(sphereDir(new THREE.Vector3()).multiplyScalar(2 + rnd() * 6));
      threads.push(new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5), mid, mid.clone().lerp(b, 0.5), b]));
    }
    const pos = new Float32Array(N_WEB * 3);
    const col = new Float32Array(N_WEB * 3);
    const size = new Float32Array(N_WEB);
    const at = new Float32Array(N_WEB).fill(1e9);
    const hubA = new Float32Array(N_WEB);
    const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    for (let i = 0; i < N_WEB; i++) {
      let near = 0;
      if (rnd() < 0.62) {
        threads[Math.floor(rnd() * threads.length)].getPoint(rnd(), V);
        V.x += g() * 0.7;
        V.y += g() * 0.7;
        V.z += g() * 0.7;
      } else {
        V.copy(hubs[Math.floor(rnd() * hubs.length)]);
        const r = 0.2 + 2.6 * rnd() * rnd();
        const d = sphereDir(new THREE.Vector3()).multiplyScalar(r);
        V.add(d);
        near = 1;
      }
      pos.set([V.x, V.y, V.z], i * 3);
      const k = rnd();
      col.set([0.95, 0.5 + 0.2 * k, 0.32 + 0.2 * k], i * 3); // dim brown-red gas
      size[i] = 1.1 + rnd() * rnd() * 2.2 + near * 0.6;
      hubA[i] = near;
      if (rnd() < (near ? 0.2 : 0.045)) {
        at[i] = 28.3 + 5.8 * Math.pow(rnd(), 0.55); // more and more of them, faster and faster
        starTimes.push(at[i]);
      }
    }
    // while the camera pulls back, a few more stars are born, more and more rarely (an own random sequence, so that the web keeps its shape)
    const late = mulberry32(4600000);
    for (let i = 0; i < N_WEB; i++) if (at[i] > 1e8 && late() < (hubA[i] ? 0.05 : 0.018)) at[i] = 35 + 11 * Math.pow(late(), 1.9);
    webGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    webGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    webGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    webGeo.setAttribute("aStarAt", new THREE.BufferAttribute(at, 1));
    webGeo.setAttribute("aHub", new THREE.BufferAttribute(hubA, 1));
  }
  // the last flight: the first knot of the web is a spiral galaxy (a free picture, said so in the line under the film); the camera dives into
  // one of its arms, down to a single warm star, our Sun
  const GAL_VERT = `
    attribute vec3 aCol; attribute float aSize;
    uniform float uPx, uA;
    varying vec3 vC; varying float vA;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vC = aCol; vA = uA;
      gl_PointSize = clamp(aSize * uPx * (6.0 / max(-mv.z, 0.04)), 1.0, 15.0);
      gl_Position = projectionMatrix * mv;
    }`;
  const SUN_VERT = `
    uniform float uPx, uSize, uA;
    varying vec3 vC; varying float vA;
    void main() {
      vC = vec3(1.0, 0.86, 0.55); vA = uA;
      gl_PointSize = uSize * uPx;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  const galGroup = new THREE.Group();
  const SUN_LOCAL = new THREE.Vector3();
  // one galaxy as points: a round warm bulge and two arms (r = 0.2 exp(0.3 theta)); put(x, y, z, r, g, b, size) takes each point
  function galaxyPoints(N, put) {
    const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    for (let i = 0; i < N; i++) {
      let x;
      let y;
      let z;
      let k;
      if (i < N * 0.22) {
        const r = Math.pow(rnd(), 1.7) * 0.34;
        sphereDir(V);
        x = V.x * r;
        y = V.y * r * 0.6;
        z = V.z * r;
        k = 1;
      } else {
        const arm = i % 2;
        const th = 0.4 + rnd() * 5.6;
        const r = 0.2 * Math.exp(0.3 * th);
        const a = th + arm * Math.PI;
        const sc = 0.05 + r * 0.12;
        x = Math.cos(a) * r + g() * sc * 2;
        z = Math.sin(a) * r + g() * sc * 2;
        y = g() * sc * 0.4;
        k = 0.35 + 0.65 * (1 - Math.min(1, r / 1.3));
      }
      // many fine, faint points; a few larger and dimmer ones give the glow; the arms are blue-white, the core warm
      const big = rnd() < 0.12;
      const br = big ? 0.22 : 0.5 + 0.5 * rnd();
      put(x, y, z, (0.62 + 0.38 * k) * br, (0.72 + 0.2 * k) * br, (1 - 0.45 * k) * br, big ? 3.2 + rnd() * 2 : 0.7 + rnd() * rnd() * 1.4);
    }
  }
  const galGeoOf = (N, withEach) => {
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    let n = 0;
    withEach((x, y, z, r, g, b, sz) => {
      if (n >= N) return;
      pos.set([x, y, z], n * 3);
      col.set([r, g, b], n * 3);
      size[n++] = sz;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    return geo;
  };
  const N_OURS = !GALAXY_END ? 0 : phone ? 6500 : 26000;
  const oursGeo = galGeoOf(N_OURS, (put) => galaxyPoints(N_OURS, put));
  {
    // the Sun: a point on the first arm
    const th = 4.1;
    const r = 0.2 * Math.exp(0.3 * th);
    SUN_LOCAL.set(Math.cos(th) * r, 0, Math.sin(th) * r);
  }
  galGroup.userData.geo = oursGeo;
  const galU = { uPx: px, uA: { value: 0 } };
  const galPts = new THREE.Points(oursGeo, pointMat(GAL_VERT, galU));
  galPts.frustumCulled = false;
  galGroup.add(galPts);
  // the other galaxies: a field of them along the way of the flight (the way: from where the camera is at 35.4 s to our galaxy); each in its own
  // size and direction, some seen from the side
  const N_FIELD_G = !GALAXY_END ? 0 : phone ? 12 : 24;
  const PER_G = phone ? 900 : 2200;
  const fieldPath = { from: new THREE.Vector3(), to: new THREE.Vector3() };
  {
    const th = 0.03 * (35.4 - 23) + 0.45;
    fieldPath.from.set(Math.sin(th) * 14, 0.22 * 14 * Math.sin(0.1 * (35.4 - 23)), Math.cos(th) * 14);
    fieldPath.to.copy(hub0).add(new THREE.Vector3(0.9, 2.4, 2.2).multiplyScalar(1.5));
  }
  const fieldCenters = [];
  const fieldGeo = galGeoOf(N_FIELD_G * PER_G, (put) => {
    const dirv = fieldPath.to.clone().sub(fieldPath.from);
    const len = dirv.length();
    dirv.normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(dirv).normalize();
    const up = dirv.clone().cross(side).normalize();
    for (let gI = 0; gI < N_FIELD_G; gI++) {
      const along = 0.04 + 0.86 * (gI + 0.3 + 0.4 * rnd()) / N_FIELD_G;
      const ang = rnd() * Math.PI * 2;
      const off = rnd() * 0.06;
      const c = fieldPath.from.clone().addScaledVector(dirv, len * along).addScaledVector(side, Math.cos(ang) * off).addScaledVector(up, Math.sin(ang) * off);
      fieldCenters.push(c.toArray().map((x) => +x.toFixed(1)));
      const m = new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3.1, rnd() * 6.3, rnd() * 3.1)), new THREE.Vector3().setScalar(0.45 + rnd() * 0.5));
      const t3 = new THREE.Vector3();
      galaxyPoints(PER_G, (x, y, z, r, g2, b, sz) => {
        t3.set(x, y, z).applyMatrix4(m);
        put(t3.x, t3.y, t3.z, r, g2, b, sz * 1.15);
      });
    }
  });
  const fieldPts = new THREE.Points(fieldGeo, pointMat(GAL_VERT, galU));
  fieldPts.frustumCulled = false;
  fieldPts.renderOrder = 5;
  scene.add(fieldPts);
  const sunGeo = new THREE.BufferGeometry();
  sunGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SUN_LOCAL.toArray()), 3));
  const sunU = { uPx: px, uSize: { value: 0 }, uA: { value: 0 } };
  const sunPts = new THREE.Points(sunGeo, pointMat(SUN_VERT, sunU));
  sunPts.frustumCulled = false;
  galGroup.add(sunPts);
  galGroup.position.copy(hub0);
  galGroup.rotation.set(0.95, 0.4, 0.15);
  galGroup.scale.setScalar(1.5);
  galGroup.visible = false;
  galGroup.renderOrder = 5;
  galPts.renderOrder = 5;
  sunPts.renderOrder = 6;
  scene.add(galGroup);
  galGroup.updateMatrixWorld(true);
  const SUN_W = galGroup.localToWorld(SUN_LOCAL.clone());
  const NORM_W = new THREE.Vector3(0, 1, 0).transformDirection(galGroup.matrixWorld);
  const Q_W = galGroup.localToWorld(new THREE.Vector3(0.9, 2.4, 2.2)); // the first approach: above the disc, a little aside
  starTimes.sort((a, b) => a - b);
  const webU = { uT: T, uPx: px, uBase: { value: 0 }, uGal: { value: 0 }, uFade: { value: 1 } };
  const web = new THREE.Points(webGeo, pointMat(WEB_VERT, webU));
  web.frustumCulled = false;
  web.renderOrder = 4;
  scene.add(web);

  // ---- the young galaxies: one large one where the camera looks (three lumps, one of them reddish) and a smaller one in every knot
  const galaxyTex = cloudTexture();
  const nebU = { uT: T, uH: { value: 800 }, uMax: { value: phone ? 230 : 480 }, uA: { value: 0 }, uMap: { value: galaxyTex } };
  const starU = { uT: T, uH: nebU.uH, uMax: { value: phone ? 60 : 110 }, uA: nebU.uA };
  const addMat = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const nebula = (() => {
    const rr = mulberry32(777001);
    const gauss = () => (rr() + rr() + rr() - 1.5) / 1.1;
    const bag = () => ({ position: [], aCol: [], aSize: [], aAt: [], aSeed: [] });
    const puffs = bag(), dust = bag(), glints = bag();
    const put = (b, v, col, size, at) => {
      b.position.push(v.x, v.y, v.z);
      b.aCol.push(...col);
      b.aSize.push(size);
      b.aAt.push(at);
      b.aSeed.push(rr());
    };
    const BLUE = [[0.05, 0.2, 0.62], [0.04, 0.36, 0.72], [0.12, 0.14, 0.5], [0.1, 0.5, 0.75]];
    const P = new THREE.Vector3();
    const Q = new THREE.Vector3();
    // a lump: gas around it, a cluster of young stars in it, a few bright stars with rays
    const lump = (centre, radius, born, warm, nPuff, nStar, nGlint, bright = 1) => {
      for (let i = 0; i < nPuff; i++) {
        P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * 1.38).add(centre); // (the gas is spread 20 % wider; the puffs keep their size)
        const col = warm && rr() < 0.7 ? [0.42, 0.17, 0.16] : BLUE[Math.floor(rr() * BLUE.length)];
        put(puffs, P, col.map((x) => x * bright), radius * (0.9 + rr() * 1.5), born + rr() * 3);
      }
      put(puffs, centre, (warm ? [0.4, 0.2, 0.18] : [0.14, 0.4, 0.66]).map((x) => x * bright), radius * 1.3, born);
      for (let i = 0; i < nStar; i++) {
        const tight = rr() < 0.55 ? 0.42 : 1;
        P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * tight).add(centre);
        const k = rr();
        const col = k < 0.1 ? [1, 0.82, 0.45] : warm && k < 0.45 ? [1, 0.62, 0.5] : k < 0.55 ? [0.55, 0.75, 1] : [0.92, 0.96, 1];
        put(dust, P, col, 0.035 + rr() * rr() * 0.14, born + Math.pow(rr(), 1.5) * 9);
      }
      for (let i = 0; i < nGlint; i++) {
        P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * 0.5).add(centre);
        put(glints, P, rr() < 0.25 ? [1, 0.8, 0.45] : [0.65, 0.82, 1], 0.45 + rr() * 0.75, born + 0.6 + rr() * 7);
      }
    };
    const k = phone ? 0.42 : 1;
    const n = (x) => Math.max(1, Math.round(x * k));
    // the large one, laid out as the camera sees it at the start of the pull-back
    const turned = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.82);
    lump(turned(0.2, -1.2, 0), 1.9, 29.2, false, n(34), n(2200), n(18), 0.72);
    lump(turned(-0.9, 2.9, -0.5), 1.25, 30.6, true, n(14), n(800), n(6), 0.85);
    lump(turned(2.6, 1.4, 0.4), 1.05, 31.8, false, n(12), n(650), n(6), 0.8);
    for (let i = 0; i < n(34); i++) {
      // wisps between and around the lumps
      const a = rr() * 6.2831;
      P.copy(turned(Math.cos(a) * (2.4 + rr() * 2.9) + 0.3, Math.sin(a) * (2.4 + rr() * 2.6) + 0.4, gauss() * 1.8));
      put(puffs, P, BLUE[Math.floor(rr() * BLUE.length)].map((x) => x * 0.5), 1.8 + rr() * 2.6, 30 + rr() * 5);
    }
    // one in every knot of the web
    webHubs.forEach((h, i) => lump(h, 1.0 + rr() * 0.9, 31 + rr() * 8, i % 6 === 2, n(13), n(260), n(3), 1.2));
    // thin gas along the threads, so that the knots are joined
    for (let i = 0; i < n(420); i++) {
      webThreads[Math.floor(rr() * webThreads.length)].getPoint(rr(), Q);
      P.set(gauss(), gauss(), gauss()).multiplyScalar(0.72).add(Q);
      put(puffs, P, BLUE[Math.floor(rr() * BLUE.length)].map((x) => x * 0.34), 1.3 + rr() * 2.2, 33 + rr() * 7);
    }
    const geo = (b) => {
      const gm = new THREE.BufferGeometry();
      for (const [name, data] of Object.entries(b)) gm.setAttribute(name, new THREE.Float32BufferAttribute(data, name === "position" || name === "aCol" ? 3 : 1));
      return gm;
    };
    const make = (b, mat, order) => {
      const o = new THREE.Points(geo(b), mat);
      o.frustumCulled = false;
      o.renderOrder = order;
      o.visible = false;
      scene.add(o);
      return o;
    };
    return [make(puffs, addMat(NEB_VERT, NEB_FRAG, nebU), 3.5), make(dust, addMat(GLINT_VERT, GLINT_FRAG, { ...starU, uMax: { value: phone ? 14 : 24 } }), 4.5), make(glints, addMat(GLINT_VERT, GLINT_FRAG, starU), 4.6)];
  })();
  const noteTimes = starTimes.filter((_, i) => i % Math.max(1, Math.floor(starTimes.length / 34)) === 0);

  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    glowU.uAspect.value = w / h;
    px.value = pixelRatio * (h / 900) * (phone ? 1.15 : 1);
  };
  window.addEventListener("resize", resize);
  resize();

  // ---- the sound
  let ac = null;
  let master = null;
  let drone = null;
  let noise = null;
  let pad = null;
  let dread = null;
  let eerie = null;
  let muted = false;
  let soundReady = false;
  const A = {};
  function buildSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = 0;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    master.connect(comp).connect(ac.destination);
    {
      // a big, dark room for the bang: an echo made of decaying noise
      const irLen = Math.floor(ac.sampleRate * 3.6);
      const ir = ac.createBuffer(2, irLen, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const k = i / irLen;
          lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * k); // darker with time
          d[i] = lp * Math.pow(1 - k, 2.4);
        }
      }
      const conv = ac.createConvolver();
      conv.buffer = ir;
      const vg = ac.createGain();
      vg.gain.value = 0.75;
      conv.connect(vg).connect(comp);
      A.verb = conv;
    }
    A.comp = comp; // (the bang goes straight to the compressor: the short silence before it, which is made on the master, does not touch it)
    // a little echo for the bells
    const delay = ac.createDelay(1.5);
    delay.delayTime.value = 0.34;
    const fb = ac.createGain();
    fb.gain.value = 0.38;
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    delay.connect(lp).connect(fb).connect(delay);
    const wet = ac.createGain();
    wet.gain.value = 0.5;
    lp.connect(wet).connect(master);
    A.bellBus = ac.createGain();
    A.bellBus.connect(master);
    A.bellBus.connect(delay);
    // the drone: a low sine and a saw, through a soft filter
    const o1 = ac.createOscillator();
    o1.type = "sine";
    o1.frequency.value = 40;
    const o2 = ac.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = 40.4;
    const df = ac.createBiquadFilter();
    df.type = "lowpass";
    df.frequency.value = 160;
    drone = { o1, o2, df, g: ac.createGain() };
    drone.g.gain.value = 0;
    o1.connect(df);
    o2.connect(df);
    df.connect(drone.g).connect(master);
    o1.start();
    o2.start();
    // noise: the whoosh of the swelling space, the roar of the plasma, the burst of the flash
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) d[i] = last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; // brown noise
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const nf = ac.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 300;
    noise = { src, nf, g: ac.createGain() };
    noise.g.gain.value = 0;
    src.connect(nf).connect(noise.g).connect(master);
    src.start();
    // the dread: a dark cluster (minor second and tritone over A1), a slow tremble, a filter that opens and closes like breathing
    {
      const dlp = ac.createBiquadFilter();
      dlp.type = "lowpass";
      dlp.frequency.value = 160;
      dlp.Q.value = 3;
      const trem = ac.createGain();
      trem.gain.value = 0.72;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.21;
      const lg = ac.createGain();
      lg.gain.value = 0.26;
      lfo.connect(lg).connect(trem.gain);
      lfo.start();
      dread = { g: ac.createGain(), lp: dlp };
      dread.g.gain.value = 0;
      for (const [f, v, ty] of [[55, 0.5, "sawtooth"], [58.27, 0.4, "sawtooth"], [77.78, 0.3, "sawtooth"], [82.41, 0.18, "triangle"], [110.6, 0.12, "sawtooth"]]) {
        const o = ac.createOscillator();
        o.type = ty;
        o.frequency.value = f;
        o.detune.value = (rnd() - 0.5) * 14;
        const og = ac.createGain();
        og.gain.value = v;
        o.connect(og).connect(dlp);
        o.start();
      }
      dlp.connect(trem).connect(dread.g).connect(master);
      // a thin, high, uneasy pair of tones (a tritone) that trembles: the cold of the empty light
      eerie = { g: ac.createGain() };
      eerie.g.gain.value = 0;
      const el = ac.createOscillator();
      el.frequency.value = 0.37;
      const elg = ac.createGain();
      elg.gain.value = 0.5;
      const em = ac.createGain();
      em.gain.value = 0.5;
      el.connect(elg).connect(em.gain);
      el.start();
      for (const f of [1244.5, 1760, 1867]) {
        const o = ac.createOscillator();
        o.type = "sine";
        o.frequency.value = f;
        o.connect(em);
        o.start();
      }
      em.connect(eerie.g).connect(master);
      const wlen = ac.sampleRate * 2;
      A.white = ac.createBuffer(1, wlen, ac.sampleRate);
      const wd = A.white.getChannelData(0);
      for (let i = 0; i < wlen; i++) wd[i] = Math.random() * 2 - 1;
    }
    // the chord of the first stars: Am9, five soft sines
    pad = { g: ac.createGain() };
    pad.g.gain.value = 0;
    for (const f of [110, 164.81, 220, 246.94, 329.63, 493.88]) {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const og = ac.createGain();
      og.gain.value = f < 200 ? 0.22 : 0.1;
      o.connect(og).connect(pad.g);
      o.start();
    }
    pad.g.connect(master);
    return true;
  }
  const NOTES = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
  function bell(freq, vol = 0.18) {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 2.2);
    for (const [m, v] of [[1, 1], [2.01, 0.3], [3.0, 0.1]]) {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * m;
      const og = ac.createGain();
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t0);
      o.stop(t0 + 2.4);
    }
    g.connect(A.bellBus);
  }
  // a ghostly breath: white noise through a narrow band that sweeps
  function ghost(f0, f1, dur, vol) {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = A.white;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 11;
    bp.frequency.setValueAtTime(f0, t0);
    bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.55);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(bp).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.1);
  }
  // a dark metal strike (inharmonic, low)
  function toll(freq, vol) {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 4.2);
    for (const [m, v] of [[1, 1], [2.76, 0.5], [5.4, 0.22], [8.93, 0.1]]) {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * m;
      const og = ac.createGain();
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t0);
      o.stop(t0 + 4.3);
    }
    g.connect(master);
    g.connect(A.bellBus);
  }
  function burst(vol, dur) {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    noise.g.gain.cancelScheduledValues(t0);
    noise.g.gain.setValueAtTime(vol, t0);
    noise.g.gain.exponentialRampToValueAtTime(0.01, t0 + dur);
  }
  function thump() {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(110, t0);
    o.frequency.exponentialRampToValueAtTime(28, t0 + 1.1);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.9, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.6);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + 1.7);
  }
  // THE bang, made of noise like a real blast and not of tones: a hard crack, a blast of noise that falls from bright to dark, a low rumble that
  // rolls on for seconds, a short pressure thump, and a spray of falling debris; all of it in a big, dark room (a made-up echo)
  function bang() {
    if (!soundReady || muted) return;
    const t0 = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = 1.8;
    const limit = ac.createDynamicsCompressor(); // (the bang has its own limiter: it may be far louder than the rest without distorting at the output)
    limit.threshold.value = -4;
    limit.knee.value = 3;
    limit.ratio.value = 20;
    limit.attack.value = 0.002;
    limit.release.value = 0.35;
    out.connect(limit).connect(ac.destination);
    const send = ac.createGain();
    send.gain.value = 0.5;
    send.connect(A.verb);
    const noiseSrc = (dur) => {
      const n = ac.createBufferSource();
      n.buffer = A.white;
      n.loop = true;
      n.loopStart = rnd() * 0.5;
      n.start(t0, rnd() * 1.5);
      n.stop(t0 + dur);
      return n;
    };
    const route = (node) => (node.connect(out), node.connect(send));
    // the weight: the middle-low range pressed hard into a soft clipper. This is what small speakers (phone, laptop) can play; the very low
    // tones below it they cannot, and without it the bang sounds like an air gun
    {
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 1023) * 2 - 1) * 3.5);
      const boom = (at, level, len) => {
        const n = ac.createBufferSource();
        n.buffer = A.white;
        n.loop = true;
        const lp = ac.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(900, at);
        lp.frequency.exponentialRampToValueAtTime(120, at + len);
        lp.Q.value = 0.9;
        const drive = ac.createGain();
        drive.gain.value = 3.2;
        const sh = ac.createWaveShaper();
        sh.curve = curve;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(level, at + 0.012);
        g.gain.setValueAtTime(level, at + 0.16);
        g.gain.exponentialRampToValueAtTime(level * 0.3, at + len * 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, at + len);
        n.connect(lp).connect(drive).connect(sh).connect(g);
        route(g);
        n.start(at, rnd() * 1.5);
        n.stop(at + len + 0.1);
        // the chest hit under it: a falling tone, clipped, so that its overtones are heard on small speakers too
        const o = ac.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(165, at);
        o.frequency.exponentialRampToValueAtTime(38, at + len * 0.6);
        const od = ac.createGain();
        od.gain.value = 2.4;
        const osh = ac.createWaveShaper();
        osh.curve = curve;
        const og = ac.createGain();
        og.gain.setValueAtTime(level * 0.8, at);
        og.gain.exponentialRampToValueAtTime(0.001, at + len * 0.75);
        o.connect(od).connect(osh).connect(og);
        route(og);
        o.start(at);
        o.stop(at + len);
      };
      boom(t0, 1.0, 3.4);
      boom(t0 + 0.24, 0.6, 2.4); // and the answers: the blast rolls back
      boom(t0 + 0.62, 0.42, 2.6);
    }
    // the crack: a very short, bright, loud burst
    {
      const n = noiseSrc(0.6);
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 180;
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(12000, t0);
      lp.frequency.exponentialRampToValueAtTime(700, t0 + 0.4);
      const g = ac.createGain();
      g.gain.setValueAtTime(1.3, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
      n.connect(hp).connect(lp).connect(g);
      route(g);
    }
    // the blast: broad noise that sweeps from bright to dark while it fades
    {
      const n = noiseSrc(3.6);
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(5000, t0);
      lp.frequency.exponentialRampToValueAtTime(130, t0 + 3.2);
      lp.Q.value = 0.7;
      const g = ac.createGain();
      g.gain.setValueAtTime(1.0, t0);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.7);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 3.5);
      n.connect(lp).connect(g);
      route(g);
    }
    // the rumble: very low noise that rolls on
    {
      const n = noiseSrc(6.5);
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(190, t0);
      lp.frequency.exponentialRampToValueAtTime(55, t0 + 6);
      lp.Q.value = 1.2;
      const am = ac.createGain(); // the roll: a slow, uneven swell of the level
      am.gain.value = 1;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 7.5;
      const lg = ac.createGain();
      lg.gain.value = 0.22;
      lfo.connect(lg).connect(am.gain);
      lfo.start(t0);
      lfo.stop(t0 + 6.5);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(2.6, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.9, t0 + 1.4);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 6.4);
      n.connect(lp).connect(am).connect(g);
      route(g);
    }
    // the thump: a short push of air, not a held tone
    {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(78, t0);
      o.frequency.exponentialRampToValueAtTime(30, t0 + 0.9);
      const g = ac.createGain();
      g.gain.setValueAtTime(1.1, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1);
      o.connect(g);
      g.connect(out);
      o.start(t0);
      o.stop(t0 + 1.2);
    }
    // the debris: many small crackles that fall quieter and rarer
    for (let i = 0; i < 46; i++) {
      const at = t0 + 0.12 + Math.pow(rnd(), 1.8) * 3.8;
      const n = ac.createBufferSource();
      n.buffer = A.white;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 700 + rnd() * 4200;
      bp.Q.value = 2 + rnd() * 5;
      const g = ac.createGain();
      const v = 0.34 * (1 - (at - t0) / 4.4) * (0.4 + rnd() * 0.6);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(v, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, at + 0.03 + rnd() * 0.09);
      n.connect(bp).connect(g);
      route(g);
      n.start(at, rnd() * 1.5);
      n.stop(at + 0.2);
    }
  }
  const target = (param, value, tc = 0.18) => param.setTargetAtTime(value, ac.currentTime, tc);
  // the sound follows the film time every frame
  function steerSound(t, fade) {
    if (!soundReady) return;
    // (a short silence just before the bang, so that it hits harder; and the fade at the end)
    const m = (muted ? 0 : 0.9) * fade * (1 - 0.92 * smooth(3.45, 3.8, t) * (1 - smooth(3.98, 4.08, t))) * (1 - smooth(GALAXY_END ? 44.0 : 45.6, GALAXY_END ? 45.3 : 48, t));
    target(master.gain, m, 0.1);
    // the drone swells at the start, climbs while space grows, hums under the plasma, stops at the flash, returns very low in the dark
    let dg = 0;
    let df = 40;
    let dc = 200;
    if (t < 4) {
      dg = lerp(0, 0.16, smooth(0.2, 3.6, t));
      df = lerp(40, 55, t / 4);
    } else if (t < 10) {
      dg = lerp(0.16, 0.2, (t - 4) / 6);
      df = lerp(55, 150, ((t - 4) / 6) ** 1.6);
      dc = lerp(220, 1100, (t - 4) / 6);
    } else if (t < 16.4) {
      dg = 0.14;
      df = 110;
      dc = 700;
    } else if (t < 23) {
      dg = 0;
    } else if (t < 33) {
      dg = lerp(0.0, 0.16, smooth(23, 26, t));
      df = 41;
      dc = 180;
    } else {
      dg = 0.1;
      df = 41;
    }
    target(drone.g.gain, dg);
    target(drone.o1.frequency, df, 0.4);
    target(drone.o2.frequency, df * 1.01, 0.4);
    target(drone.df.frequency, dc, 0.3);
    // noise
    if (t >= 4 && t < 16.3) {
      const n = (t < 10 ? lerp(0, 0.025, smooth(4, 8, t)) : lerp(0.03, 0.05, smooth(10, 15.5, t))) + (t < 8.5 ? 0.5 * Math.exp(-(t - 4) * 1.1) : 0);
      target(noise.g.gain, n, 0.25);
      target(noise.nf.frequency, t < 10 ? lerp(120, 700, (t - 4) / 6) : lerp(400, 2600, smooth(10, 16, t)), 0.3);
    } else if (t < 16.3 || t > 18.5) target(noise.g.gain, 0, 0.3);
    // the chord of the first stars
    // the same chord (Am9) is the music of the beginning and of the end: it swells in with the point, sings under the plasma, and is gone at the flash
    const chord = t > 32.8 ? lerp(0, 0.34, smooth(32.8, 35, t)) : 0;
    // the dread, from the first heartbeat to the birth of the stars: it grows before the bang, hits with it, stays under the plasma, thins in the empty light, grows heavy in the dark, and gives way when the first star lights
    let dd = 0;
    let dfq = 160;
    if (t < 4) {
      dd = lerp(0, 0.34, smooth(0.3, 3.7, t));
      dfq = lerp(110, 420, smooth(0.3, 3.9, t));
    } else if (t < 10) {
      dd = lerp(0.5, 0.26, smooth(4, 8, t));
      dfq = lerp(900, 260, smooth(4, 9, t));
    } else if (t < 16.4) {
      dd = 0.22 + 0.06 * Math.sin(t * 0.9);
      dfq = 240 + 120 * Math.sin(t * 0.7);
    } else if (t < 23) {
      dd = lerp(0.2, 0.09, smooth(16.4, 19, t));
      dfq = 170;
    } else if (t < 28.2) {
      dd = lerp(0.09, 0.34, smooth(23, 26.5, t)) * (1 - smooth(27.6, 28.6, t));
      dfq = lerp(150, 260, smooth(23, 27.5, t));
    } else if (t < 30) dd = 0.34 * (1 - smooth(28.2, 29.6, t));
    target(dread.g.gain, dd, 0.35);
    target(dread.lp.frequency, dfq, 0.3);
    target(eerie.g.gain, 0.03 * smooth(16.6, 18.2, t) * (1 - smooth(25.6, 27.8, t)), 0.6);
    target(pad.g.gain, chord, 0.5);
  }

  // ---- the film
  let t = 0;
  // turning the web with the finger or the mouse, only while the camera pulls back; who has turned it stays in the picture until "Continue"
  const DRAG_FROM = 35;
  const HOLD_AT = 45.5;
  let yaw = 0;
  let pitch = 0;
  let grabbed = false;
  let drag = null;
  let velYaw = 0; // (turns per second after letting go; it dies down in one to three seconds)
  let velPitch = 0;
  let last = performance.now();
  let raf = 0;
  let ended = false;
  let cueFlash = false;
  let cueNote = 0;
  let sceneShown = -1;
  // the opening, made to be listened to: a heart that beats faster (the beat of the point), a glassy rise, the boom, then a run of bells that climbs
  // and speeds up while space grows, and slow low bells in the hot plasma
  const HEART = [0.7, 1.57, 2.1, 2.53, 2.89, 3.21, 3.5, 3.77];
  const RUN = [];
  for (let at = 4.6, dt = 1.1, i = 0; at < 9.8; at += dt, dt *= 0.9, i++) RUN.push([at, i]);
const LATE = []; // the notes of the late stars: further and further apart, softer and softer
for (let at = 35, gap = 0.32; at < 46.2; at += gap, gap *= 1.16) LATE.push(at);
const DARK = [110, 116.54, 82.41, 155.56, 87.31, 138.59];
  const PENTA = [220, 261.63, 329.63, 392, 440, 523.25, 659.25, 783.99, 880, 1046.5, 1318.5, 1568];
  const LOW = [[10.6, 55], [12.2, 58.27], [13.7, 41.2], [15.0, 77.78]];
  function rise() {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.085, t0 + 3.7);
    g.gain.linearRampToValueAtTime(0, t0 + 5.2);
    for (const m of [1, 1.0595, 1.414, 2.12]) {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(180 * m, t0);
      o.frequency.exponentialRampToValueAtTime(1700 * m, t0 + 5.2);
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 5.3);
    }
    g.connect(A.bellBus);
  }
  function beat(k) {
    if (!soundReady) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(70 + k * 6, t0);
    o.frequency.exponentialRampToValueAtTime(38, t0 + 0.28);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.28 + k * 0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + 0.45);
  }
  const crossed = (prev, now, at) => prev < at && now >= at;
  const dispatchCues = (prev, now) => {
    if (crossed(prev, now, 0.25)) rise();
    HEART.forEach((at, k) => crossed(prev, now, at) && beat(k));
    if (GALAXY_END && crossed(prev, now, 35.6)) rise();
    if (GALAXY_END && crossed(prev, now, 43.4)) for (const f of [440, 659.25, 987.77, 1318.5]) bell(f, 0.2);
    if (crossed(prev, now, 4.0)) {
      bang();
      bell(110, 0.3);
    }
    for (const [at, i] of RUN) if (crossed(prev, now, at)) toll(DARK[i % DARK.length], 0.12);
    for (const [at, f] of LOW) if (crossed(prev, now, at)) toll(f * 2, 0.2);
    if (crossed(prev, now, 5.0)) ghost(1800, 300, 4.5, 0.12);
    if (crossed(prev, now, 11.0)) ghost(500, 2400, 5, 0.08);
    if (crossed(prev, now, 17.2)) ghost(2600, 700, 5, 0.1);
    if (crossed(prev, now, 20.0)) ghost(400, 1500, 4.5, 0.1);
    if (crossed(prev, now, 22.4)) (toll(55, 0.26), toll(58.27, 0.2));
    if (crossed(prev, now, 24.0)) ghost(1200, 220, 5, 0.12);
    if (crossed(prev, now, 26.0)) ghost(220, 1700, 2.2, 0.12);
    if (prev < 16.35 && now >= 16.35) for (const [f, v] of [[440, 0.12], [622.25, 0.1], [932.33, 0.06]]) bell(f, v); // the light is free: a cold, uneasy chime (a tritone), no second bang
    while (cueNote < noteTimes.length && noteTimes[cueNote] <= now) {
      if (noteTimes[cueNote] > prev - 0.5) {
        const p = Math.min(1, (noteTimes[cueNote] - 28) / 6);
        bell(NOTES[Math.min(NOTES.length - 1, Math.floor(p * 8) + Math.floor(rnd() * 3))], 0.1 + 0.1 * p);
      }
      cueNote++;
    }
    LATE.forEach((at, k) => crossed(prev, now, at) && bell(NOTES[5 + Math.floor(rnd() * 6)], 0.15 * (1 - (k / LATE.length) * 0.65)));
    if (prev < 33.0 && now >= 33.0) for (const f of [220, 329.63, 493.88, 659.25]) bell(f, 0.2);
  };

  function draw() {
    // the camera and what is shown, by scene
    let cx = 0;
    let cy = 0;
    let cz = 14;
    let infOn = t > 3.0 && t < 10.6;
    const plaOn = t > 9.4 && t < 17.4;
    const ligOn = t > 16.2 && t < 24;
    const webOn = t > 22.4;
    // glow: the first point and its blast, the fog of the plasma, the flash
    let gl = 0;
    let rad = 0.05;
    let flash = 0;
    const col = glowU.uCol.value;
    col.setRGB(1, 1, 1);
    if (t < 4) {
      // a point that beats faster, then swells into the blast
      const beat = 0.5 + 0.5 * Math.sin(t * t * 3.2);
      gl = lerp(0.2, 0.55, smooth(0, 3, t)) * (0.75 + 0.25 * beat) + smooth(3.0, 4.0, t) * 0.6;
      rad = lerp(0.008, 0.014, smooth(0, 3, t)) + smooth(3.2, 4.0, t) * 0.2;
    } else if (t < 10) {
      const f = (t - 4) / 6;
      gl = lerp(0.6, 0.05, smooth(0, 0.35, f));
      rad = lerp(0.22, 0.6, smooth(0, 1, f));
      col.setRGB(1, lerp(0.95, 0.72, f), lerp(0.85, 0.45, f));
    } else if (t < 16.4) {
      gl = 0.13 * smooth(10, 11, t) * (1 + 0.5 * smooth(14, 16.3, t)) * (1 + 0.14 * Math.sin(t * 11) * Math.sin(t * 6.7)); // (flickering, like embers)
      rad = 3.0;
      const c = smooth(10, 16, t);
      col.setRGB(1, lerp(0.85, 0.22, c), lerp(0.55, 0.05, c));
    } else if (t < 23) {
      // the flash of the freed light, then it fades into the dark
      flash = 0.14 * smooth(16.0, 16.15, t) * (1 - smooth(16.2, 16.8, t)); // (short and soft: the tearing fog is to be seen, not hidden by white)
      gl = 0.07 * smooth(16.6, 17.8, t) * (1 - smooth(17.8, 20, t));
      rad = 3.0;
      col.setRGB(0.8, 0.9, 1);
    }
    if (GALAXY_END && t > 42.4) {
      gl = 0.9 * smooth(42.6, 44.0, t);
      rad = lerp(0.03, 0.7, smooth(42.6, 44.2, t));
      col.setRGB(1, 0.86, 0.55);
      flash = smooth(43.6, 44.95, t);
    }
    // the bang: a white flash that flares at 4.0 s and a fast shock wave of rings
    flash = Math.max(flash, 1.0 * smooth(3.85, 4.02, t) * (1 - smooth(4.08, 4.95, t)));
    glowU.uRingT.value = t < 4 ? t : 4 * 1 + (t - 4) * 3.2;
    glowU.uRingA.value = t < 4.0 ? 0 : t < 5.6 ? 0.9 * (1 - smooth(4.0, 5.6, t)) : 0; // (no rings before the bang: only the shock wave of the bang itself)
    glowU.uGlow.value = gl;
    glowU.uCore.value = lerp(0.007, 0.013, smooth(0, 3.2, t)) * (1 + 0.08 * Math.sin(t * t * 3.2)) + 0.03 * smooth(3.4, 4.0, t);
    glowU.uCoreA.value = t < 4.1 ? smooth(0.15, 0.7, t) * (1 - smooth(3.98, 4.1, t)) : 0;
    glowU.uRad.value = rad;
    glowU.uFlash.value = flash;
    glow.visible = glowU.uCoreA.value > 0.003 || gl > 0.003 || flash > 0.003 || glowU.uRingA.value > 0.003;

    if (infOn) {
      const f = Math.max(0, Math.min(1, (t - 4) / 6));
      infU.uE.value = t - 4; // (the shader lets every point start at its own moment and slows it down after the throw)
      infU.uAlpha.value = 0.85 * smooth(3.98, 4.3, t) * (1 - smooth(9.2, 10.4, t));
      cz = 14;
    }
    inf.visible = infOn;
    {
      // the debris: thrown out in a fraction of a second (fast), then it coasts; the camera is hit by the front of it
      const e = Math.max(0, t - 4.0);
      deb.visible = t > 3.98 && t < 9.2;
      debU.uE.value = e;
      debU.uAlpha.value = 0.95 * smooth(3.98, 4.12, t) * (1 - smooth(7.4, 9.5, t));
      const kick = t > 4 && t < 7 ? 30 * Math.exp(-(t - 4) * 2.6) : 0; // a punch of the field of view
      if (Math.abs(camera.fov - (60 + kick)) > 0.01) {
        camera.fov = 60 + kick;
        camera.updateProjectionMatrix();
      }
    }
    if (plaOn) {
      cz = t < 10 ? 14 : 0;
      plaU.uTravel.value = (t - 9.4) * (6 + 14 * smooth(9.4, 16, t));
      plaU.uAlpha.value = 0.95 * smooth(9.4, 10.6, t) * (1 - smooth(15.9, 16.6, t));
      plaU.uCool.value = smooth(10, 15.8, t);
      plaU.uHaze.value = smooth(9.8, 10.8, t) * (1 - smooth(15.6, 16.5, t));
    }
    pla.visible = plaOn;
    cloud.visible = plaOn;
    fireU.uAmt.value = 0.9 * smooth(9.6, 11.2, t) * (1 - smooth(17.4, 17.8, t)) * (1 + 0.1 * Math.sin(t * 9) * Math.sin(t * 5.3));
    fireU.uCool.value = smooth(10, 15.8, t);
    fire.visible = fireU.uAmt.value > 0.003;
    const o = Math.max(0, Math.min(1, (t - 16.05) / 1.65));
    fireU.uOpen.value = 1 - Math.pow(1 - o, 1.4); // (a little faster at first)
    if (ligOn) {
      const dt = Math.max(0, t - 16.5);
      ligU.uR.value = 1.0 + dt * 15;
      ligU.uAlpha.value = 0.9 * smooth(16.4, 16.9, t) * (1 - smooth(19.5, 23.5, t));
    }
    lig.visible = ligOn;
    if (webOn) {
      webU.uBase.value = (lerp(0, 0.55, smooth(22.8, 27, t)) + lerp(0, 0.5, smooth(33, 36, t)) + lerp(0, 0.35, smooth(38, 46, t))) * (GALAXY_END ? 1 - 0.8 * smooth(37, 39.5, t) : 1);
      webU.uGal.value = smooth(34, 37, t);
      webU.uFade.value = GALAXY_END ? 1 - smooth(35.6, 37.6, t) : 1;
    }
    web.visible = webOn;
    fx.visible = (t > 16.4 && t < 23.4) || (!GALAXY_END && t > 28.0 && t < 33.0);
    rays.visible = t > 16.3 && t < 22.4;
    if (rays.visible) {
      rayU.uE.value = t - 16.3;
      rayU.uA.value = 0.95 * smooth(16.3, 16.9, t) * (1 - 0.75 * smooth(19.2, 20.4, t)) * (1 - smooth(21.2, 22.4, t));
    }
    const nebOn = !GALAXY_END && t > 29;
    for (const o of nebula) o.visible = nebOn;
    if (nebOn) {
      nebU.uA.value = smooth(29, 32, t);
      nebU.uH.value = renderer.domElement.height;
    }
    const galOn = GALAXY_END && t > 34.6;
    galGroup.visible = galOn;
    fieldPts.visible = galOn;
    if (galOn) {
      galU.uA.value = 1.3 * smooth(35.0, 36.4, t);
      sunU.uA.value = smooth(41.2, 42.4, t);
      sunU.uSize.value = lerp(14, 170, smooth(41.4, 43.6, t));
      galGroup.rotation.y = 0.4 + 0.02 * (t - 34.6);
      galGroup.updateMatrixWorld(true);
      SUN_W.copy(SUN_LOCAL).applyMatrix4(galGroup.matrixWorld);
      NORM_W.set(0, 1, 0).transformDirection(galGroup.matrixWorld);
      Q_W.set(0.9, 2.4, 2.2).applyMatrix4(galGroup.matrixWorld);
    }
    // the camera: inside the plasma, still while the light flies, then in among the threads, and at the end far out to see the whole web
    if (t < 16.5) {
      const shake = t > 3.95 && t < 8 ? 0.95 * Math.exp(-(t - 3.95) * 1.5) : 0;
      cx += Math.sin(t * 83) * shake;
      cy += Math.cos(t * 71) * shake;
      camera.position.set(cx, cy, cz);
      camera.lookAt(0, 0, cz - 10);
    } else if (t < 23) {
      camera.position.set(0, 0, 0.0);
      camera.lookAt(0, 0, -10);
    } else {
      const orbit = (tt, out) => {
        const dist = tt < 34 ? lerp(32, 14, smooth(23, 34, tt)) : lerp(14, 38, smooth(35, 47, tt)); // (after the stars: a slow pull-back, so that the finished web can be seen)
        const th = 0.03 * (tt - 23) + 0.45;
        return out.set(Math.sin(th) * dist, 0.22 * dist * Math.sin(0.1 * (tt - 23)), Math.cos(th) * dist);
      };
      if (!GALAXY_END || t < 35.4) {
        orbit(t, camera.position);
        if (yaw || pitch) {
          const sph = new THREE.Spherical().setFromVector3(camera.position);
          sph.theta += yaw;
          sph.phi = Math.max(0.15, Math.min(Math.PI - 0.15, sph.phi + pitch));
          camera.position.setFromSpherical(sph);
        }
        camera.lookAt(0, 0, 0);
      } else {
        // the rush: from the web to the galaxy, then down into its arm to the Sun
        const A = orbit(35.4, new THREE.Vector3());
        const a = smooth(35.4, 40.2, t);
        const b = smooth(40.0, 43.6, t);
        // along the line through the field of galaxies (they were placed on it), and at its end over to the first approach of ours
        camera.position.copy(fieldPath.from).lerp(fieldPath.to, a).lerp(Q_W, smooth(0.8, 1, a));
        const sunClose = SUN_W.clone().addScaledVector(NORM_W, 0.07);
        camera.position.lerp(sunClose, b * b);
        const aim = new THREE.Vector3(0, 0, 0).lerp(galGroup.position, smooth(35.4, 37.4, t)).lerp(SUN_W, b);
        camera.lookAt(aim);
      }
    }
    T.value = t;
    renderer.render(scene, camera);
  }

  const clockEl = () => {
    const L = clockAt(t);
    timeEl.replaceChildren(`${tx.time}: `, Object.assign(document.createElement("b"), { textContent: clockLabel(L, lang) }));
    // the size of space in the inflation (at least 10^26 times, the usual figure): a big number that rolls up, so that the scene can be read
    pointEl.style.opacity = "0"; // (the sentence under the picture says it already)
    grow.style.opacity = "0";
    if (t > 4.2 && t < 10) grow.textContent = tx.grow;
    barFill.style.width = `${(Math.max(0, Math.min(1, (L + 43) / (17.64 + 43))) * 100).toFixed(1)}%`;
  };
  const showScene = () => {
    let k = -1;
    for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i][0] && t < SCENES[i][1]) k = i;
    if (k !== sceneShown) {
      sceneShown = k;
      if (k >= 0) text.textContent = tx.scenes[k];
      text.classList.toggle("bb-on", k >= 0);
    }
  };

  function frame(now) {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (dev && api.hold) return void draw(); // (developing: freeze the film to look at one moment, see seek)
    // the film time runs slower in the opening (the point and the build-up get more time) and faster through the dark time (the light flying
    // on in the dark, the gas gathering): the first stars come earlier
    const prev = t;
    t += dt * (t < 4.4 ? 0.7 : t > 4.6 && t < 8.6 ? 0.667 : t > 18.8 && t < 28.2 ? 1.4 : 1); // (4.6 to 8.6 runs slower: the points flying out last two seconds longer)
    if (grabbed && t > HOLD_AT) t = HOLD_AT;
    if (!drag && (velYaw || velPitch)) {
      yaw += velYaw * dt;
      pitch = Math.max(-1.4, Math.min(1.4, pitch + velPitch * dt));
      const k = Math.exp(-dt * 1.5);
      velYaw *= k;
      velPitch *= k;
      if (Math.hypot(velYaw, velPitch) < 0.03) velYaw = velPitch = 0;
    }
    if (t >= FILM_LENGTH) return end("done");
    dragEl.classList.toggle("bb-on", !GALAXY_END && !grabbed && t >= DRAG_FROM);
    dispatchCues(prev, t);
    steerSound(t, 1);
    showScene();
    clockEl();
    draw();
  }

  // ---- the controls
  const paintSound = () => {
    soundBtn.textContent = !soundReady ? tx.tap : muted ? `🔇 ${tx.soundOn}` : `🔊 ${tx.soundOff}`;
    soundBtn.classList.toggle("bb-pulse", !soundReady);
  };
  const wake = async () => {
    try {
      if (!ac && !buildSound()) return;
      if (ac.state !== "running") await ac.resume();
      soundReady = ac.state === "running";
    } catch {
      soundReady = false;
    }
    paintSound();
  };
  soundBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!soundReady) return wake();
    muted = !muted;
    paintSound();
  });
  const firstTap = () => {
    if (!soundReady) wake();
  };
  root.addEventListener("pointerdown", firstTap, { once: false });
  root.addEventListener("pointerdown", (e) => {
    if (GALAXY_END || t < DRAG_FROM || e.target.closest("button")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, vx: 0, vy: 0 };
    velYaw = velPitch = 0; // (a finger on the picture stops it)
    root.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!grabbed && Math.hypot(dx, dy) < 6) return;
    if (!grabbed) {
      grabbed = true;
      skip.textContent = tx.next;
      skip.classList.add("bb-next");
    }
    yaw -= dx * 0.006;
    pitch = Math.max(-1.4, Math.min(1.4, pitch - dy * 0.005));
    const sec = Math.max(0.008, (e.timeStamp - drag.at) / 1000);
    drag.vx = 0.6 * ((-dx * 0.006) / sec) + 0.4 * drag.vx;
    drag.vy = 0.6 * ((-dy * 0.005) / sec) + 0.4 * drag.vy;
    drag.at = e.timeStamp;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  for (const type of ["pointerup", "pointercancel"]) {
    root.addEventListener(type, (e) => {
      if (drag && e.timeStamp - drag.at < 120) {
        // let go while moving: the web keeps turning on its own
        velYaw = Math.max(-3.5, Math.min(3.5, drag.vx));
        velPitch = Math.max(-2, Math.min(2, drag.vy));
      }
      drag = null;
    });
  }
  const onKey = (e) => {
    if (e.key === "Escape") end("skip");
    else if (!soundReady && e.key.length === 1) wake();
  };
  document.addEventListener("keydown", onKey);
  skip.addEventListener("click", (e) => {
    e.stopPropagation();
    end("skip");
  });
  // the sound is tried at once (it works if the visitor has already tapped on the page); if not, the first tap brings it in
  buildSound();
  ac?.resume?.().then(() => {
    soundReady = ac.state === "running";
    paintSound();
  }).catch(() => {});
  paintSound();

  const stopMem = memWatch("bigbang", renderer);
  // a visitor who leaves in the middle of the film is no crash: the marker is taken away when the page goes (a page closed by the system does not get here)
  const leave = () => {
    try {
      if (localStorage.getItem("memlog-open") === "bigbang") localStorage.removeItem("memlog-open");
    } catch {}
  };
  window.addEventListener("pagehide", leave);
  // the end: at the natural end (or "Continue") calmly, first to black, then the first screen comes up slowly behind it; a skip stays quick
  function end(why) {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    const calm = why === "done" || (why === "skip" && grabbed);
    root.classList.add(calm ? "bb-calm" : "bb-out");
    if (soundReady) {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setTargetAtTime(0, ac.currentTime, calm ? 0.45 : 0.12);
    }
    const free = () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pagehide", leave);
      stopMem();
      for (const o of [infGeo, debGeo, plaGeo, cloudGeo, ligGeo, webGeo, glowGeo, oursGeo, fieldGeo, sunGeo]) o.dispose();
      for (const o of nebula) {
        o.geometry.dispose();
        o.material.dispose();
      }
      galaxyTex.dispose();
      rayGeo.dispose();
      rays.material.dispose();
      fx.material.dispose();
      for (const m of [fire, inf, deb, pla, cloud, lig, web, glow, galPts, fieldPts, sunPts]) m.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.width = canvas.height = 1;
    };
    const gone = () => {
      try {
        ac?.close();
      } catch {}
      root.remove();
      css.remove();
    };
    setTimeout(
      () => {
        free(); // (the film's graphics memory is given back before the first screen is built)
        if (!calm) gone();
        else canvas.remove();
        onEnd?.(why);
        if (!calm) return;
        setTimeout(() => {
          root.classList.add("bb-out");
          setTimeout(gone, 2900);
        }, 900);
      },
      calm ? 1700 : 950
    );
  }

  if (reduced) {
    // a visitor who asked for less motion gets no film (hero.js does not even start it); kept for safety
    queueMicrotask(() => end("reduced"));
  } else raf = requestAnimationFrame(frame);

  const api = {
    hold: false,
    debug: () => ({ centers: fieldCenters, cam: camera.position.toArray(), from: fieldPath.from.toArray(), to: fieldPath.to.toArray(), ours: galGroup.position.toArray(), q: Q_W.toArray() }),
    close: () => end("skip"),
    seek(sec) {
      const prev = t;
      t = Math.max(0, Math.min(FILM_LENGTH - 0.01, sec));
      cueNote = noteTimes.findIndex((x) => x > t);
      if (cueNote < 0) cueNote = noteTimes.length;
      if (prev > t) cueFlash = false;
      showScene();
      clockEl();
      draw();
    },
    get time() {
      return t;
    },
  };
  if (dev) window.__bbfilm = api;
  return api;
}
