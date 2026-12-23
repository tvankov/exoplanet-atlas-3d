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
  [10.8, 15.8],
  [17.0, 21.0],
];
const IGNITE = 16;
const END_AT = 21.5; // the buttons come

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
    float env = smoothstep(1.12, 0.5, length(vec2(R / wide, p.y / mix(1.0, 3.0, flatn))) * ragged) * exp(-pow(p.y / high, 2.0));
    hue = 0.0;
    if (env < 0.01) return 0.0;
    
    // back to where this gas came from
    float turn = k * 1.5 / (R + 0.5) + uT * 0.06 + flatn * max(uT - 11.0, 0.0) * 0.12 / (R + 0.25);
    float c = cos(turn), s = sin(turn);
    vec3 from = vec3(c * p.x + s * p.z, p.y * mix(1.0, 3.2, flatn), c * p.z - s * p.x) * mix(1.0, 1.4, k);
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
    float d = env * smoothstep(mix(0.6, 0.38, flatn), mix(0.86, 0.8, flatn), n + (0.12 - fray * 0.5) * (1.0 - flatn)) * mix(1.7, 2.8, k);
    // the light of the star opens a hole and drives the rest away
    float hit = max(uT - IGN - R * 0.7, 0.0);
    float hole = 0.06 + hit * 0.17;
    d *= smoothstep(hole - 0.05, hole + 0.12, length(p)) * exp(-hit * 0.28);
    d += d * 1.6 * exp(-pow((length(p) - hole - 0.1) / 0.09, 2.0)) * step(0.001, hit);
    return d * smoothstep(0.035, 0.11, length(p));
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

    // the ball of the star, when it is there
    float R = 0.135 * on * (1.0 + 0.25 * exp(-since * 2.0));
    float b = dot(uEye, rd), c0 = dot(uEye, uEye);
    float hitBall = b * b - (c0 - R * R);
    float tBall = hitBall > 0.0 && on > 0.0 ? -b - sqrt(hitBall) : 1e9;

    // the stretch of the ray that lies in the gas
    float disc = b * b - (c0 - 1.96);
    if (disc > 0.0) {
      float t0 = max(-b - sqrt(disc), 0.0), t1 = min(-b + sqrt(disc), tBall);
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
        // the wreath of the lit star: tongues of light standing out from the ball on all sides
        if (on > 0.0 && r > R && r < 0.55) {
          float tongue = noise(p / r * 5.5 + vec3(0.0, uT * 0.25, r * 5.0 - uT * 1.4));
          float fine_ = noise(p / r * 13.0 + vec3(r * 9.0 - uT * 2.2));
          col += T * vec3(0.45, 0.7, 1.0) * (pow(tongue, 4.0) * 1.3 + pow(fine_, 5.0)) * exp(-(r - R) / 0.075) * dt * 34.0 * on;
        }
        // the heart that begins to glow where the gas gathers
        col += T * mix(vec3(0.25, 0.5, 1.0), vec3(0.85, 0.95, 1.0), exp(-r / 0.05)) * exp(-r / 0.085) * dt * 9.0 * smoothstep(4.0, 8.5, uT) * (1.0 - smoothstep(10.0, 13.0, uT));
        // the glow round the star shines through thin gas and is hidden by thick
        col += T * starlight * exp(-r / size) * dt * 13.0 * born;
        if (jet > 0.001) {
          float h = abs(p.y);
          vec2 axis = p.xz - 0.05 * h * vec2(sin(h * 13.0 - uT * 5.0), cos(h * 13.0 - uT * 5.0));
          float reach = 0.15 + 1.1 * smoothstep(10.2, 13.5, uT);
          float wide = 0.012 + h * 0.075;
          float near = exp(-dot(axis, axis) / (wide * wide));
          if (near > 0.01 && h < reach) {
            float knot = noise(vec3(p.x * 16.0, h * 13.0 - uT * 6.5, p.z * 16.0));
            col += T * mix(vec3(0.8, 0.92, 1.0), vec3(0.12, 0.3, 1.0), smoothstep(0.05, 0.75, h)) * near * knot * knot * smoothstep(reach, reach * 0.3, h) * smoothstep(0.03, 0.1, h) * jet * dt * 34.0;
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
          vec3 lit = own * (0.14 + 2.8 * shade * shade) * (1.0 + 0.9 * smoothstep(9.0, 13.0, uT) * (1.0 - on)) + starlight * near * shade * 2.6;
          lit += mix(vec3(0.2, 0.45, 1.0), vec3(0.8, 0.93, 1.0), exp(-r * r * 30.0)) * exp(-r * r * 9.0) * 3.2 * born * (1.0 - smoothstep(8.5, 12.0, uT)); // (a glowing heart in the densest part)
          lit += vec3(0.45, 0.8, 1.0) * pow(shade, 6.0) * 0.75 * (1.0 - born); // (lit edges)
          lit = mix(lit, vec3(0.75, 0.9, 1.0) * (0.4 + shade), min(near * near * 0.55, 0.85));
          float a = 1.0 - exp(-d * dt * 14.0);
          col += T * a * lit * smoothstep(0.0, 1.6, uT);
          T *= 1.0 - a;
        }
        t += dt;
      }
    }
    if (tBall < 1e8) {
      vec3 n = normalize(uEye + rd * tBall);
      float limb = max(0.0, dot(n, -rd));
      float grain = noise(n * 12.0 + uT * 0.6) * 0.6 + noise(n * 28.0 - uT * 0.9) * 0.4;
      col += T * vec3(0.78, 0.9, 1.15) * max(0.0, 0.2 + 1.25 * pow(limb, 0.8) + (grain - 0.5) * 2.1);
      col += T * vec3(0.3, 0.6, 1.0) * pow(1.0 - limb, 3.0) * 1.2;
      T = 0.0;
    }
    gl_FragColor = vec4(col, T);
  }`;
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
      col += vec3(0.86, 0.93, 1.0) * exp(-since * 3.0) * on * (0.2 + 1.2 * exp(-r / 0.11));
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
  tone(55, 0, IGNITE + 0.2, 0.22, "sine", 110, 3);
  tone(82.4, 1, IGNITE - 0.8, 0.1, "triangle", 196, 4);
  tone(220, 6, IGNITE - 6, 0.05, "sine", 660, 3.5);
  [2.2, 4.6, 7.0, 9.4, 11.8, 14.2].forEach((at, i) => tone(440 * 2 ** ((i % 8) / 6), at, 2.2, 0.04, "sine", 440 * 2 ** ((i % 8) / 6), 0.02));
  tone(90, IGNITE, 2.6, 0.55, "sine", 28, 0.02);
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
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 52 : 72 }, vertexShader: QUAD_VERT, fragmentShader: VOLUME_FRAG.replace(/IGN/g, IGNITE.toFixed(1)), uniforms: { uT: T, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uStar: star, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: SHOW_FRAG, uniforms: { uT: T, uAspect: { value: 1 }, uRound: { value: 0 }, uStar: star, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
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
    quad.material = volMat;
    renderer.setRenderTarget(target);
    renderer.render(paint, flat);
    quad.material = showMat;
    renderer.setRenderTarget(null);
    renderer.render(paint, flat);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] : 0, k >= 0 ? WORD_AT[k][1] : 0);
    const time = tx.times[t < 5.4 ? 0 : t < 10.6 ? 1 : t < IGNITE + 0.5 ? 2 : 3];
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
      for (const x of [geo, volMat, showMat, noiseTex, target]) x.dispose();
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
