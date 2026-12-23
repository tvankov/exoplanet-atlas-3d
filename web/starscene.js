// The scene of the station "Sterne" (Entwurf B): one and the same gas all the way through, drawn as a volume (a ray per pixel walks through it).
// A cold cloud drifts, is drawn inwards from the inside out and winds itself into spirals, flattens to a thick disk with two jets, and the light
// of the star in its middle at last blows it away. Nothing is faded in as a new picture: the same noise field is squeezed and twisted.
// An artist's picture, much sped up. The times are those of a star like the Sun (NASA: a cloud collapses, a protostar forms after about
// 100,000 years, the Sun took about 50 million years to mature).
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";

const TEXT = {
  de: {
    words: [["WOLKE"], ["SCHWERKRAFT"], ["SCHEIBE"], ["STERN"]],
    times: ["Eine kalte Wolke aus Gas und Staub", "Nach etwa 100.000 Jahren", "Nach etwa 1 Million Jahren", "Nach etwa 50 Millionen Jahren"],
    note: "Eine Darstellung, kein Foto. Zeiten für einen Stern wie die Sonne (NASA).",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["CLOUD"], ["GRAVITY"], ["DISK"], ["STAR"]],
    times: ["A cold cloud of gas and dust", "After about 100,000 years", "After about 1 million years", "After about 50 million years"],
    note: "An artist's picture, not a photo. Times for a star like the Sun (NASA).",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [0.6, 5.2],
  [5.6, 10.4],
  [10.8, 14.4],
  [18.0, 22.0],
];
const IGNITE = 17;
const RUSH = 13.6; // from here the gas rushes into the middle
const END_AT = 22.5; // the buttons come

const CSS = `
.st-scene{position:fixed;inset:0;z-index:1000;background:#000;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;transition:opacity .9s;animation:st-in .8s ease both}
.st-scene.st-out{opacity:0;pointer-events:none}
@keyframes st-in{from{opacity:0}}
.st-scene canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.st-scene canvas.bb-title{pointer-events:none}
.st-scene button{font:inherit;cursor:pointer}
.st-scene .st-top{position:absolute;top:max(12px,env(safe-area-inset-top));height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(8,12,24,.55);color:#e8eeff;font-size:14px}
.st-scene .bb-time{position:absolute;left:16px;right:16px;bottom:calc(max(64px,env(safe-area-inset-bottom) + 58px));text-align:center;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:rgba(200,215,255,.85);pointer-events:none}
.st-scene .st-note{position:absolute;left:20px;right:20px;bottom:calc(max(10px,env(safe-area-inset-bottom)));text-align:center;font-size:9px;color:rgba(255,255,255,.3);pointer-events:none}
.st-scene .st-end{position:absolute;left:16px;right:16px;bottom:calc(max(96px,env(safe-area-inset-bottom) + 90px));max-width:420px;margin:0 auto;display:flex;flex-direction:column;gap:8px;opacity:0;pointer-events:none;transition:opacity 1s}
.st-scene .st-end.st-on{opacity:1;pointer-events:auto}
.st-scene .st-next{min-height:52px;border:0;border-radius:999px;background:#e6f0ff;color:#06101f;font-weight:700}
.st-scene .st-more{min-height:40px;border:0;background:none;color:#c9d8ee;text-shadow:0 0 10px #000}
`;

const QUAD_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// the volume: the gas with its light and shadows, the jets, the glow and the ball of the star. Drawn smaller than the screen, gas is soft.
const VOLUME_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT;
  uniform vec3 uEye, uRight, uUp, uFwd;
  uniform vec2 uStar, uLens;

  uniform sampler2D uNoise;
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
    return mix(v.g, v.r, f.z);
  }
  // how far the gas has been drawn in (k) and flattened (flatn), at the radius R
  void times(float R, out float k, out float flatn) {
    k = smoothstep(0.0, 1.0, (uT - 2.6 - R * 2.0) / 6.5);
    flatn = smoothstep(0.0, 1.0, (uT - 7.5 - R * 1.4) / 4.5);
  }
  // the density at p; hue tells the colour of this bit of gas, which it keeps the whole way
  float gas(vec3 p, int octaves, out float hue) {
    float R = length(p.xz);
    float k, flatn;
    times(R, k, flatn);
    float all_ = smoothstep(3.0, 10.0, uT); // (the whole cloud shrinks)
    float wide = mix(mix(1.18, 0.6, all_), 0.94, flatn);
    float high = mix(mix(0.8, 0.46, all_), 0.03 + 0.14 * R, flatn);
    float ragged = 1.0 + (noise(p * 2.1 + 5.0) - 0.5) * 1.5 * (1.0 - flatn);
    float env = smoothstep(1.12, 0.42, length(vec2(R / wide, p.y / mix(1.0, 3.0, flatn))) * ragged) * exp(-pow(p.y / high, 2.0));
    hue = 0.0;
    if (env < 0.01) return 0.0;
    
    // back to where this gas came from
    float turn = k * 1.5 / (R + 0.5) + uT * 0.06 + flatn * max(uT - 11.0, 0.0) * 0.12 / (R + 0.25);
    float c = cos(turn), s = sin(turn);
    vec3 from = vec3(c * p.x + s * p.z, p.y * mix(1.0, 3.2, flatn), c * p.z - s * p.x) * mix(1.0, 1.4, k);
    from *= 1.0 + smoothstep(RUSH, IGN - 0.2, uT) * 0.7 / (1.0 + R); // (the gas rushes in)
    vec3 x = from * 2.3 + vec3(3.1, 7.7, 1.9);
    x += (noise(x * 1.3 + uT * 0.05) - 0.5) * 1.1;
    float n = 0.0, a = 0.55;
    for (int i = 0; i < 5; i++) {
      if (i >= octaves) break;
      n += a * noise(x);
      x = x * 2.17 + 4.3;
      a *= 0.5;
    }
    if (octaves < 4) n += 0.06;
    hue = noise(from * 1.6 + 11.0);
    float fray = abs(noise(from * 4.2 + 2.0) - 0.5); // (thin threads and holes)
    float d = env * smoothstep(mix(0.46, 0.38, flatn), mix(0.95, 0.8, flatn), n + (0.12 - fray * 0.5) * (1.0 - flatn)) * mix(mix(0.3, 0.9, k), 2.8, flatn);
    // the light of the star opens a hole and drives the rest away
    float hit = max(uT - IGN - R * 0.7, 0.0);
    float hole = 0.06 + hit * 0.17;
    d *= smoothstep(hole - 0.05, hole + 0.12, length(p)) * exp(-hit * 0.28);
    d += d * 1.6 * exp(-pow((length(p) - hole - 0.1) / 0.09, 2.0)) * step(0.001, hit);
    // the young star clears a hollow round itself, so that it can be seen
    float open_ = smoothstep(6.5, 11.0, uT);
    return d * smoothstep(mix(0.035, 0.16, open_), mix(0.11, 0.42, open_), length(p));
  }
  void main() {
    vec2 ndc = (vUv - uStar) * 2.0;
    vec3 rd = normalize(uFwd + uRight * ndc.x * uLens.x + uUp * ndc.y * uLens.y);
    vec3 col = vec3(0.0);
    float T = 1.0;
    float born = smoothstep(3.5, 12.0, uT);
    float since = uT - IGN;
    float on = smoothstep(0.0, 0.5, since);
    float jet = smoothstep(10.2, 12.0, uT) * (1.0 - smoothstep(0.0, 1.2, since));
    vec3 starlight = mix(vec3(0.45, 0.4, 1.0), vec3(0.62, 0.85, 1.0), born) * born * (0.55 + 1.5 * on);
    float beat = 1.0 + 0.09 * sin(uT * (2.5 + born * 4.0)) * (1.0 - on);
    float size = (0.02 + 0.03 * born) * beat;

    // the star in the making: first a loose churning knot of hot gas, then denser, rounder, and at last with a surface
    float gather = smoothstep(6.0, 11.0, uT);
    float calm = smoothstep(9.0, IGN + 1.6, uT);
    // shortly before the outbreak it beats faster and faster and draws itself tight
    float rush = smoothstep(RUSH, IGN - 0.2, uT) * step(uT, IGN);
    float pulse = sin(pow(max(uT - RUSH, 0.0), 2.0) * 3.4) * rush;
    float Rs = mix(0.21, 0.14, smoothstep(7.0, IGN + 0.8, uT)) * (1.0 - 0.45 * rush) * (1.0 + 0.16 * pulse);
    float ragged = mix(1.1, 0.05, calm);
    float b = dot(uEye, rd), c0 = dot(uEye, uEye);

    // the stretch of the ray that lies in the gas
    float disc = b * b - (c0 - 1.96);
    if (disc > 0.0) {
      float t0 = max(-b - sqrt(disc), 0.0), t1 = -b + sqrt(disc);
      float top = mix(1.0, 0.34, smoothstep(10.0, 15.0, uT));
      top = mix(top, 1.25, step(0.001, jet));
      if (abs(rd.y) > 1e-3) {
        float a0 = (-top - uEye.y) / rd.y, a1 = (top - uEye.y) / rd.y;
        t0 = max(t0, min(a0, a1));
        t1 = min(t1, max(a0, a1));
      }
      float dt = (t1 - t0) / float(STEPS);
      float t = t0 + dt * (0.25 + 0.5 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453));
      for (int i = 0; i < STEPS; i++) {
        if (t > t1 || T < 0.02) break;
        vec3 p = uEye + rd * t;
        float r = length(p);
        float st = dt * mix(0.4, 1.0, smoothstep(Rs * 1.15, Rs * 1.7, r)); // (finer steps where the star is, and only there, or they run out)
        if (gather > 0.0 && r < Rs * (1.0 + ragged)) {
          float turn = uT * 0.9 + 0.35 / (r + 0.08) * (1.0 - calm);
          float c = cos(turn), s = sin(turn);
          vec3 w = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
          float churn = noise(w * mix(17.0, 19.0, calm) + vec3(0.0, uT * 0.7, 0.0)) * 0.6 + noise(w * mix(39.0, 41.0, calm) - uT * 1.1) * 0.4;
          float edge = r - Rs * (1.0 + (churn - 0.5) * ragged * 2.4);
          float body = (1.0 - smoothstep(-0.015, mix(0.11, 0.012, calm), edge)) * gather;
          if (body > 0.003) {
            float limb = max(0.0, dot(p / max(r, 1e-3), -rd));
            vec3 heat = mix(vec3(0.25, 0.22, 0.95), vec3(0.45, 0.72, 1.0), smoothstep(7.0, 13.0, uT));
            heat = mix(heat, vec3(0.8, 0.92, 1.15), on);
            float tone = max(0.0, mix(0.3, 1.15, on) + (churn - 0.5) * mix(2.4, 2.3, on) + 1.3 * exp(-r / (Rs * 0.4)) * (1.0 - on));
            heat = mix(heat, vec3(1.0, 0.97, 0.95), exp(-r * r / (Rs * Rs * 0.12)) * (1.0 - on));
            vec3 glowing = heat * tone * mix((1.0 + gather * 0.7) * (1.0 + rush * (1.2 + pulse)), 0.34 + 0.85 * pow(limb, 0.6), on);
            float a = 1.0 - exp(-body * st * mix(3.0, 90.0, calm));
            col += T * a * glowing;
            col += T * heat * body * st * 2.5 * (1.0 - calm); // (hot gas that shines through itself)
            T *= 1.0 - a;
          }
        }
        // the wreath of the lit star: tongues of light standing out from the ball on all sides
        if (on > 0.0 && r > Rs && r < 0.55) {
          float tongue = noise(p / r * 5.5 + vec3(0.0, uT * 0.25, r * 5.0 - uT * 1.4));
          float fine_ = noise(p / r * 13.0 + vec3(r * 9.0 - uT * 2.2));
          col += T * vec3(0.45, 0.7, 1.0) * (pow(tongue, 4.0) * 1.3 + pow(fine_, 5.0)) * exp(-(r - Rs) / 0.075) * st * 34.0 * on;
        }
        // the heart that begins to glow where the gas gathers
        col += T * mix(vec3(0.25, 0.5, 1.0), vec3(0.85, 0.95, 1.0), exp(-r / 0.05)) * exp(-r / 0.085) * st * 5.0 * smoothstep(4.0, 8.5, uT) * (1.0 - smoothstep(10.0, 13.0, uT));
        // the glow round the star shines through thin gas and is hidden by thick
        col += T * starlight * exp(-r / size) * st * 5.0 * born;
        if (jet > 0.001) {
          float h = abs(p.y);
          vec2 axis = p.xz - 0.05 * h * vec2(sin(h * 13.0 - uT * 5.0), cos(h * 13.0 - uT * 5.0));
          float reach = 0.15 + 1.1 * smoothstep(10.2, 13.5, uT);
          float wide = 0.012 + h * 0.075;
          float near = exp(-dot(axis, axis) / (wide * wide));
          if (near > 0.01 && h < reach) {
            float knot = noise(vec3(p.x * 16.0, h * 13.0 - uT * 6.5, p.z * 16.0));
            col += T * mix(vec3(0.8, 0.92, 1.0), vec3(0.12, 0.3, 1.0), smoothstep(0.05, 0.75, h)) * near * knot * knot * smoothstep(reach, reach * 0.3, h) * smoothstep(0.03, 0.1, h) * jet * st * 34.0;
          }
        }
        float hue;
        float d = gas(p, 4, hue);
        if (d > 0.004) {
          vec3 own = mix(vec3(0.02, 0.08, 0.45), vec3(0.04, 0.42, 0.95), smoothstep(0.3, 0.55, hue));
          own = mix(own, vec3(0.38, 0.07, 0.62), smoothstep(0.6, 0.78, hue));
          // shadow: how much gas stands between this bit and the light (from the middle, or from above before there is one)
          vec3 lamp = mix(normalize(vec3(-0.5, 0.8, 0.3)), -p / max(r, 1e-3), born);
          float unused;
          float shade = exp(-(gas(p + lamp * 0.07, 3, unused) * 2.4 + gas(p + lamp * 0.22, 2, unused) * 1.6) * 2.0);
          float near = born / (0.45 + r * r * 7.0);
          float flatn_ = smoothstep(8.0, 12.0, uT);
          vec3 lit = own * (mix(0.6, 0.14, flatn_) + mix(1.3, 2.8, flatn_) * shade * shade) * (1.0 + 0.9 * smoothstep(9.0, 13.0, uT) * (1.0 - on)) + starlight * near * shade * 2.6;
          lit += mix(vec3(0.2, 0.45, 1.0), vec3(0.8, 0.93, 1.0), exp(-r * r * 30.0)) * exp(-r * r * 9.0) * 3.2 * born * (1.0 - smoothstep(8.5, 12.0, uT)); // (a glowing heart in the densest part)
          lit += vec3(0.45, 0.8, 1.0) * pow(shade, 6.0) * 0.3 * (1.0 - born); // (lit edges)
          lit = mix(lit, vec3(0.75, 0.9, 1.0) * (0.4 + shade), min(near * near * 0.55, 0.85));
          float a = 1.0 - exp(-d * st * 14.0);
          col += T * a * lit * smoothstep(0.0, 1.6, uT);
          T *= 1.0 - a;
        }
        t += st;
      }
    }
    gl_FragColor = vec4(col, T);
  }`;
// the fluff and the stars in the gas, drawn as in the film. They go the same way as the gas: the cloud shrinks, winds up and flattens.
// position: radius, angle, height at the start; aKind: 0 goes into the disk, 1 streams into the star in the middle, again and again
const FLOW_VERT = `
  uniform float uT, uH, uMax, uBig;
  attribute vec3 aCol;
  attribute float aSize, aSeed, aKind;
  varying vec3 vC;
  varying float vA, vSeed;
  void main() {
    float R0 = position.x, a = position.y, y = position.z;
    float k = smoothstep(0.0, 1.0, (uT - 2.6 - R0 * 2.0) / 6.5);
    float flatn = smoothstep(0.0, 1.0, (uT - 7.5 - R0 * 1.4) / 4.5);
    float all_ = smoothstep(3.0, 10.0, uT);
    float R = mix(R0 * mix(1.0, 0.55, all_), 0.12 + R0 * 0.72, flatn);
    y = mix(y * mix(1.0, 0.55, all_), y * 0.07, flatn);
    a += k * 1.5 / (R + 0.5) + uT * 0.06 + flatn * max(uT - 11.0, 0.0) * 0.12 / (R + 0.25);
    float alpha = smoothstep(0.0, 1.6, uT + aSeed);
    float since = uT - IGN;
    if (aKind > 0.5) {
      // falling in along a spiral
      float c = fract(uT * 0.2 + aSeed * 7.0 + pow(max(uT - RUSH, 0.0), 2.0) * 0.12);
      float from = 0.55 + aSeed * 0.35;
      R = mix(from, 0.07, c * c);
      a = position.y + c * c * 7.0 + uT * 0.1;
      y = position.z * 0.12 * (1.0 - c);
      alpha *= smoothstep(6.0, 8.5, uT) * (1.0 - smoothstep(-0.9, -0.4, since)) * smoothstep(0.0, 0.15, c) * (1.0 - smoothstep(0.55, 0.95, c)) * 0.6;
    }
    vec3 p = vec3(cos(a) * R, y, sin(a) * R);
    // before the star lights up everything is pulled hard inwards
    float pull = smoothstep(RUSH, IGN - 0.2, uT);
    p *= 1.0 - pull * 0.5 / (1.0 + R);
    // what comes to the middle goes into the star; packed closer, each gives less light (or it burns out to a white patch)
    if (aKind < 0.5) alpha *= mix(1.0, smoothstep(0.14, 0.55, length(p)), smoothstep(5.5, 9.5, uT)) * mix(1.0, 0.55, all_);
    float hit = max(since - R * 0.7, 0.0);
    p *= 1.0 + hit * (0.2 + aSeed * 0.35);
    alpha *= exp(-hit * 0.45);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = alpha * smoothstep(0.7, 2.2, -mv.z) * uBig;
    vC = aCol;
    vSeed = aSeed;
    // (in the disk the billows are drawn out thin, or they would hide everything)
    vA *= mix(1.0, 0.4, flatn);
    gl_PointSize = clamp(aSize * mix(1.0, 0.5, flatn) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 1.4, uMax);
    gl_Position = projectionMatrix * mv;
  }`.replace(/IGN/g, IGNITE.toFixed(1)).replace(/RUSH/g, RUSH.toFixed(1));
// a light deep in the cloud: a soft glow without any rays
const LIGHT_FRAG = `
  precision highp float;
  uniform float uT;
  varying vec3 vC; varying float vA, vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = exp(-d * d * 28.0) * 0.9 + pow(max(0.0, 1.0 - d), 2.6) * 0.45;
    gl_FragColor = vec4(vC * glow * vA * (0.85 + 0.15 * sin(uT * (0.8 + vSeed) + vSeed * 20.0)), 1.0);
  }`;

// a puff of cotton, worked out from noise: soft round swellings, bright where the light from above falls on them. Four of them, two by two.
function puffTexture() {
  const size = 256;
  let seed = 41;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const grid = Float32Array.from({ length: 4096 }, rnd);
  const smooth = (x) => x * x * (3 - 2 * x);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
    const at = (a, b) => grid[(a & 63) + (b & 63) * 64];
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    return top + (at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx - top) * fy;
  };
  const data = new Uint8Array(size * size * 4 * 4);
  const dens = new Float32Array(size * size);
  for (let cell = 0; cell < 4; cell++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let billow = 0, a = 0.55, f = 5 / size;
        for (let o = 0; o < 4; o++) {
          billow += a * Math.abs(2 * noise(x * f + cell * 17 + o * 5, y * f + cell * 29) - 1);
          a *= 0.55;
          f *= 2.1;
        }
        const fall = Math.max(0, 1 - ((x / size - 0.5) ** 2 + (y / size - 0.5) ** 2) / 0.23);
        dens[y * size + x] = smooth(Math.min(1, Math.max(0, fall * (0.45 + 1.15 * billow) * 1.5 - 0.22)));
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = dens[y * size + x];
        const above = dens[Math.max(0, y - 14) * size + x];
        const k = (((cell >> 1) * size + y) * size * 2 + (cell & 1) * size + x) * 4;
        data[k] = data[k + 1] = data[k + 2] = 255 * Math.min(1, Math.max(0, 0.5 + 1.7 * (d - above)));
        data[k + 3] = 255 * d;
      }
    }
  }
  const t = new THREE.DataTexture(data, size * 2, size * 2);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
// (not turned: the light stays on top. Laid over what is behind it, so the billows keep their shape)
const PUFF_FRAG = `
  precision highp float;
  uniform sampler2D uMap;
  varying vec3 vC; varying float vA, vSeed;
  void main() {
    vec2 p = gl_PointCoord;
    if (fract(vSeed * 29.0) > 0.5) p.x = 1.0 - p.x;
    vec2 cell = vec2(step(0.5, fract(vSeed * 7.0)), step(0.5, fract(vSeed * 13.0)));
    vec4 t = texture2D(uMap, (p + cell) * 0.5);
    gl_FragColor = vec4(vC * t.a * vA * (0.08 + 1.35 * t.r * t.r * t.r), 0.0);
  }`;

// lumps of fluff, each with its own dust and stars: radius, angle, height
function lumpsOfStars(count, spread, make) {
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.1;
  let place = 7;
  const at = () => ((place = (place * 16807) % 2147483647) / 2147483647);
  const lumps = Array.from({ length: 16 }, () => ({ x: (at() + at() - 1) * 1.15, y: (at() + at() - 1) * 0.7, z: (at() + at() - 1) * 1.15 }));
  const bag = { position: [], aCol: [], aSize: [], aSeed: [], aKind: [] };
  for (let i = 0; i < count; i++) {
    const lump = lumps[i % lumps.length];
    const wide = spread * (i % 5 === 0 ? 2.4 : 1);
    const x = lump.x + gauss() * wide, y = lump.y + gauss() * wide * 0.8, z = lump.z + gauss() * wide;
    const item = make(i, rnd, Math.max(-1, Math.min(1, (y - lump.y) / wide + (lump.x - x) / wide * 0.4))); // (last: how high on its billow)
    bag.position.push(Math.hypot(x, z), Math.atan2(z, x), y);
    bag.aCol.push(...item.col);
    bag.aSize.push(item.size);
    bag.aSeed.push(rnd());
    bag.aKind.push(item.kind ?? 0);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data] of Object.entries(bag)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, name === "position" || name === "aCol" ? 3 : 1));
  return g;
}

// onto the screen: far stars behind the gas, and the rays of the lit star in front of it
const SHOW_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect, uRound;
  uniform vec2 uStar;
  uniform sampler2D uVol, uNoise;
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return texture2D(uNoise, (i + f + 0.5) / 256.0).r;
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 5; k++) { v += a * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= 0.52; }
    return v;
  }
  void main() {
    vec2 q = (vUv - uStar) * vec2(uAspect, 1.0);
    float r = length(q);
    vec2 dir = q / max(r, 1e-4);
    float since = uT - IGN;
    float on = smoothstep(0.0, 0.5, since);
    vec4 vol = texture2D(uVol, vUv);
    // two depths of stars: they pass each other as the view turns
    vec3 col = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float deep = float(i);
      vec2 g = (q + vec2(uRound * (0.35 - 0.2 * deep), 3.0)) * (38.0 + 45.0 * deep), c = floor(g), f = fract(g) - 0.5;
      vec4 h = texture2D(uNoise, (c + 0.5 + deep * 71.0) / 256.0);
      col += mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.92, 0.82), h.a) * step(0.93, h.r) * smoothstep(0.1, 0.0, length(f - (h.gb - 0.5) * 0.7)) * (0.55 - 0.25 * deep);
    }
    col = col * vol.a + vol.rgb;
    // a moment of almost dark, only the point in the middle is left
    float hush = smoothstep(IGN - 0.9, IGN - 0.15, uT) * (1.0 - step(IGN, uT));
    col *= 1.0 - 0.9 * hush * smoothstep(0.012, 0.09, r);
    col += vec3(0.85, 0.93, 1.0) * exp(-r / 0.008) * hush * (1.0 + 0.5 * sin(uT * 38.0));
    if (since > 0.0) {
      float grow = smoothstep(0.0, 2.0, since);
      float flow = fbm(dir * 6.5 + vec2(r * 15.0 - uT * 1.1, r * 9.0));
      float fine = fbm(dir * 15.0 - r * 21.0 + uT * 1.6);
      float R = 0.036;
      col += vec3(0.4, 0.66, 1.0) * pow(flow, 3.0) * 1.7 * exp(-max(r - R, 0.0) / (0.02 + 0.04 * grow)) * smoothstep(R * 0.7, R * 1.2, r) * on;
      col += vec3(0.85, 0.93, 1.0) * pow(fine, 4.0) * 2.2 * exp(-max(r - R, 0.0) / (0.01 + 0.018 * grow)) * smoothstep(R * 0.7, R * 1.1, r) * on;
      col += vec3(1.0, 0.99, 0.97) * exp(-pow(r / (R * 0.8), 2.0)) * 0.3 * on;
      float cross = exp(-abs(q.y) / 0.0013) * exp(-abs(q.x) / 0.1) + exp(-abs(q.x) / 0.0013) * exp(-abs(q.y) / 0.12);
      col += vec3(0.8, 0.9, 1.0) * cross * 0.45 * grow;
      // long rays shooting out, a shell of light behind them, and the flash over everything
      float spread = 0.05 + since * 0.4;
      float ray = pow(noise(dir * 26.0 + 9.0), 5.0) * 1.6 + pow(noise(dir * 61.0 - since * 0.7), 8.0) * 2.4 + pow(noise(dir * 9.0 + since), 3.0);
      col += mix(vec3(1.0, 0.95, 0.85), vec3(0.45, 0.6, 1.0), smoothstep(0.02, 0.4, r)) * ray * exp(-r / spread) * exp(-since * 1.3) * 2.6;
      float torn = fbm(dir * 7.0 + 3.0);
      float shell = r - since * 0.5 * (0.85 + 0.3 * torn);
      col += mix(vec3(0.5, 0.25, 0.95), vec3(0.4, 0.82, 1.0), torn) * exp(-shell * shell / (0.0003 + since * 0.0022)) * exp(-since * 1.3) * (0.5 + 2.4 * torn * torn);
      col += vec3(0.88, 0.94, 1.0) * exp(-since * 3.4) * (0.9 + 2.5 * exp(-r / 0.13));
    }
    // bright places keep their colour instead of burning out
    float m = max(max(col.r, col.g), col.b);
    float to = 1.0 - exp(-m * 1.3);
    col *= to / max(m, 1e-4);
    col = mix(col, vec3(to), smoothstep(0.9, 1.0, to) * 0.7);
    col *= mix(0.45, 1.0, smoothstep(0.1, 0.32, vUv.y)); // (darker behind the text)
    col += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }`.replace(/IGN/g, IGNITE.toFixed(1));

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// sound, made here: a low drone that rises while the cloud falls, a deep hit and a bright chord when the star lights up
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
  tone(55, 0, IGNITE - 0.7, 0.22, "sine", 110, 3);
  tone(82.4, 1, IGNITE - 1.7, 0.1, "triangle", 196, 4);
  tone(220, 6, IGNITE - 6.7, 0.05, "sine", 660, 3.5);
  // the gas rushes in: a rising howl and heartbeats that come closer and closer, then silence
  tone(110, RUSH, IGNITE - 0.6 - RUSH, 0.14, "sawtooth", 660, 2.4);
  [0, 0.75, 1.35, 1.85, 2.25, 2.55, 2.75].forEach((at, i) => tone(72, RUSH + at, 0.28, 0.3 + i * 0.04, "sine", 38, 0.015));
  [2.2, 4.6, 7.0, 9.4, 11.8].forEach((at, i) => tone(440 * 2 ** ((i % 8) / 6), at, 2.2, 0.04, "sine", 440 * 2 ** ((i % 8) / 6), 0.02));
  tone(90, IGNITE, 3.2, 0.7, "sine", 26, 0.01);
  // and the outbreak itself: a roar of noise that sinks and fades
  const roar = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
  const wave = roar.getChannelData(0);
  for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(), low = ac.createBiquadFilter(), loud = ac.createGain();
  const boom = ac.currentTime + IGNITE;
  src.buffer = roar;
  low.type = "lowpass";
  low.frequency.setValueAtTime(5000, boom);
  low.frequency.exponentialRampToValueAtTime(90, boom + 3.2);
  loud.gain.setValueAtTime(0.0001, boom);
  loud.gain.exponentialRampToValueAtTime(0.55, boom + 0.02);
  loud.gain.exponentialRampToValueAtTime(0.0001, boom + 3.8);
  src.connect(low).connect(loud).connect(master);
  src.start(boom);
  [261.6, 392, 523.3, 659.3, 784].forEach((f, i) => tone(f, IGNITE + 0.1 + i * 0.12, 8, 0.07, "sine", f, 0.3));
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, IGNITE + 2 + i * 1.3, 2.5, 0.025, "sine", f, 0.02));
  return { ac, master };
}

let playing = false;
// onNext: the visitor goes on; onMore: to the lesson; a skip closes the scene and nothing else happens
export function playStarScene({ lang, onNext, onMore }) {
  if (playing) return;
  playing = true;
  const tx = TEXT[lang] ?? TEXT.en;
  const style = el("style");
  style.textContent = CSS;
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
  // noise for three directions out of a flat picture: green is red, moved by (37, 17), the step from one slice to the next
  let seed = 11;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  const T = { value: 0 };
  const star = { value: new THREE.Vector2(0.5, 0.57) };
  const vec = () => ({ value: new THREE.Vector3() });
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 74 : 100 }, vertexShader: QUAD_VERT, fragmentShader: VOLUME_FRAG.replace(/IGN/g, IGNITE.toFixed(1)).replace(/RUSH/g, RUSH.toFixed(1)), uniforms: { uT: T, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uStar: star, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: SHOW_FRAG, uniforms: { uT: T, uAspect: { value: 1 }, uRound: { value: 0 }, uStar: star, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
  const puffTex = puffTexture();
  const H = { value: 800 };
  const flow = (fragmentShader, max, big) =>
    new THREE.ShaderMaterial({ vertexShader: FLOW_VERT, fragmentShader, uniforms: { uT: T, uH: H, uMax: { value: max }, uBig: { value: big }, uMap: { value: puffTex } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const BLUE = [[0.05, 0.2, 0.62], [0.04, 0.36, 0.72], [0.12, 0.14, 0.5], [0.1, 0.5, 0.75], [0.3, 0.1, 0.55]];
  // three sizes over each other give the fluff: wide veils, the billows, and small bright curls
  const puffGeo = lumpsOfStars(phone ? 560 : 950, 0.135, (i, rnd, up) => {
    const kind = i % 9 === 0 ? 1 : 0;
    const sort = Math.floor((i * 3) / (phone ? 560 : 950)); // (the wide ones are drawn first, the small curls on top)
    const bright = [0.16, 0.22, 0.27][sort] * Math.max(0.25, 1 + up * 1.1); // (lit from above: the fluff stands out)
    const col = BLUE[Math.floor(rnd() * BLUE.length)];
    const white = Math.max(0, up - 0.35) * (sort ? 0.2 : 0.06);
    return { col: col.map((x, c) => x * bright + [0.25, 0.45, 0.7][c] * white * 0.5), size: kind ? 0.08 + rnd() * 0.1 : [0.5, 0.23, 0.1][sort] * (0.6 + rnd() * 0.8), kind };
  });
  const lightGeo = lumpsOfStars(phone ? 16 : 24, 0.12, (i, rnd) => ({ col: i % 6 === 0 ? [1, 0.85, 0.65] : [0.62, 0.82, 1], size: 0.14 + rnd() * rnd() * 0.3 }));
  const layer = (g, m) => {
    const points = new THREE.Points(g, m);
    points.frustumCulled = false;
    const sc = new THREE.Scene();
    sc.add(points);
    return sc;
  };
  const puffMat = flow(PUFF_FRAG, phone ? 230 : 380, 1);
  const lightMat = flow(LIGHT_FRAG, phone ? 150 : 260, 1);
  const puffs = layer(puffGeo, puffMat), lights = layer(lightGeo, lightMat);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  renderer.autoClear = false;
  let fine = phone ? 0.95 : 1; // how many points of the volume for one of the screen's (CSS) points; lowered if the device is slow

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
  endBox.append(next, more);
  const title = createTitle(lang, { words: tx.words, styles: [5, 0, 3, 3] });
  root.append(canvas, title.canvas, timeEl, note, endBox, soundBtn, skip);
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

  let t = 0;
  let last = performance.now();
  let raf = 0;
  let slow = 1 / 60, changed = performance.now() + 1500;
  let ended = false;
  const dev = new URLSearchParams(location.search).has("dev");
  const api = { hold: false, seek: (x) => (t = x) };
  if (dev) window.__star = api;
  const draw = () => {
    T.value = t;
    // one slow, steady approach, round and a little above the disk
    const go = THREE.MathUtils.smoothstep(t, 0, 20);
    const tall = innerWidth < innerHeight;
    const far = (8.4 - 3.5 * go) * (tall ? 1 : 0.7);
    const tilt = 0.52 - 0.17 * go;
    const round = 0.2 + t * 0.07;
    const u = volMat.uniforms;
    u.uEye.value.set(Math.sin(round) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(round) * Math.cos(tilt) * far);
    u.uFwd.value.copy(u.uEye.value).negate().normalize();
    u.uRight.value.crossVectors(u.uFwd.value, new THREE.Vector3(0, 1, 0)).normalize();
    u.uUp.value.crossVectors(u.uRight.value, u.uFwd.value);
    u.uRight.value.applyAxisAngle(u.uFwd.value, -0.2); // (a little askew)
    u.uUp.value.applyAxisAngle(u.uFwd.value, -0.2);
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    u.uLens.value.set(half * (innerWidth / innerHeight), half);
    showMat.uniforms.uRound.value = round;
    camera.position.copy(u.uEye.value);
    camera.up.copy(u.uUp.value);
    camera.lookAt(0, 0, 0);
    quad.material = volMat;
    renderer.setRenderTarget(target);
    renderer.render(paint, flat);
    H.value = target.height;
    renderer.render(puffs, camera);
    renderer.render(lights, camera);
    quad.material = showMat;
    renderer.setRenderTarget(null);
    renderer.render(paint, flat);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] : 0, k >= 0 ? WORD_AT[k][1] : 0);
    const time = tx.times[t < 5.4 ? 0 : t < 10.6 ? 1 : t < IGNITE + 1 ? 2 : 3];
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
    // too slow for this device: a smaller volume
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
      for (const x of [geo, volMat, showMat, noiseTex, target, puffTex, puffGeo, lightGeo, puffMat, lightMat]) x.dispose();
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
