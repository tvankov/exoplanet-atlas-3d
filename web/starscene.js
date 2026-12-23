// The scene of the station "Sterne" (Entwurf B), in five steps: a cold cloud of gas and dust, which falls together under its own gravity to a
// glowing young protostar, flattens to a disk with two jets, grows planets in the disk, and at last shines as a star. An artist's picture, much sped up. The times are those of a star like the Sun
// (NASA: a cloud collapses, a protostar forms after about 100,000 years, the Sun took about 50 million years to mature).
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { NEB_FRAG, GLINT_FRAG, cloudTexture } from "./bigbangfilm.js"; // the blue gas and the stars with rays of the film

const TEXT = {
  de: {
    words: [["WOLKE"], ["SCHWERKRAFT"], ["SCHEIBE"], ["PLANETEN"], ["STERN"]],
    times: ["Eine kalte Wolke aus Gas und Staub", "Nach etwa 100.000 Jahren", "Nach etwa 1 Million Jahren", "Nach einigen Millionen Jahren", "Nach etwa 50 Millionen Jahren"],
    note: "Eine Darstellung, kein Foto. Zeiten für einen Stern wie die Sonne (NASA).",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["CLOUD"], ["GRAVITY"], ["DISK"], ["PLANETS"], ["STAR"]],
    times: ["A cold cloud of gas and dust", "After about 100,000 years", "After about 1 million years", "After a few million years", "After about 50 million years"],
    note: "An artist's picture, not a photo. Times for a star like the Sun (NASA).",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [0.6, 5.4],
  [5.8, 10.2],
  [10.6, 15.6],
  [16.0, 20.6],
  [21.4, 25.2],
];
const IGNITE = 21;
const END_AT = 25; // the buttons come
// the orbits of the four planets in the picture: radius, size, start angle, colour (the picture is not to scale)
const PLANETS = [
  [1.7, 0.11, 0.9, [0.75, 0.66, 0.6]],
  [2.6, 0.17, 3.4, [0.35, 0.6, 1.0]],
  [3.9, 0.36, 5.3, [0.92, 0.78, 0.62]],
  [5.3, 0.27, 2.1, [0.55, 0.85, 0.95]],
];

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

// the gas, drawn like the young galaxies of the film (soft blue clouds, stars with rays): it falls inwards, the closer to the middle the faster
// it turns, and it flattens; when the star lights up, the loose gas is pushed away in a shell
const MOVE = `
  uniform float uT, uH, uMax;
  attribute vec3 aCol; attribute float aSize, aAt, aSeed;
  varying vec3 vC; varying float vA, vSeed;
  // position: radius, angle, height
  vec3 moved(out float fall, out float wind) {
    fall = smoothstep(1.0, 11.0, uT);
    fall = fall * fall * (3.0 - 2.0 * fall);
    float disk = 0.35 + position.x * 0.46;
    float flat_ = smoothstep(8.5, 13.0, uT);
    float r = mix(position.x, disk, fall);
    float turn = position.y + uT * 0.02 + fall * fall * 7.0 / (0.8 + disk) + max(0.0, uT - 11.0) * 0.45 / (0.8 + disk);
    float y = position.z * mix(1.0, mix(0.42, 0.07, flat_), fall);
    wind = smoothstep(IGN, IGN + 4.0, uT);
    vec3 p = vec3(cos(turn) * r, y, sin(turn) * r);
    return p * (1.0 + wind * (0.8 + aSeed * 1.8));
  }`.replace(/IGN/g, IGNITE.toFixed(1));
const CLOUD_VERT = `${MOVE}
  void main() {
    float fall, wind;
    vec4 mv = modelViewMatrix * vec4(moved(fall, wind), 1.0);
    float dist = -mv.z;
    vA = smoothstep(0.0, 2.0, uT - aAt) * smoothstep(2.0, 7.0, dist) * mix(1.0, 0.36, fall) * (1.0 - 0.6 * smoothstep(10.0, 15.0, uT)) * (1.0 - wind * 0.8);
    vC = mix(aCol, vec3(0.3, 0.75, 1.0) * length(aCol), wind * 0.35);
    vSeed = aSeed;
    gl_PointSize = min(uMax, aSize * mix(1.0, 0.55, fall) * (1.0 + wind * 0.5) * uH * 0.5 * projectionMatrix[1][1] / max(dist, 0.5));
    gl_Position = projectionMatrix * mv;
  }`;
const STARS_VERT = `${MOVE}
  void main() {
    float fall, wind;
    vec3 p = moved(fall, wind);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float age = uT - aAt;
    vA = step(0.0, age) * smoothstep(0.0, 0.4, age) * (0.75 + 0.25 * sin(uT * (2.0 + aSeed * 4.0) + aSeed * 30.0));
    vC = aCol;
    vSeed = aSeed;
    gl_PointSize = clamp(aSize * (1.0 + 1.4 * exp(-max(age, 0.0) * 1.5)) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 2.0, uMax);
    gl_Position = projectionMatrix * mv;
  }`;

// the disk round the young star: rings and swirls that turn faster inside; the planets sweep their paths clear in it
const DISK_VERT = `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const DISK_FRAG = `
  precision highp float;
  varying vec2 vP;
  uniform float uT, uLayer;
  uniform vec4 uGaps;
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
    float r = length(vP);
    float grow = smoothstep(8.5, 13.0, uT);
    float edge = 7.2 * (0.5 + 0.5 * grow);
    if (r > edge || r < 0.35) discard;
    // the swirl: the angle runs ahead the closer to the middle
    float a = atan(vP.y, vP.x) - uT * 1.5 / (0.8 + r) + uLayer * 2.0;
    vec2 sw = vec2(cos(a), sin(a)) * r;
    float n = fbm(sw * 1.5 + uLayer * 7.0);
    float rings = 0.72 + 0.28 * sin(r * 6.5 + n * 4.0);
    float body = rings * (0.35 + 1.3 * n * n);
    float fade = smoothstep(edge, edge * 0.55, r + (fbm(sw * 0.8 + 5.0) - 0.5) * 2.4) * smoothstep(0.35, 0.9, r);
    float clear = smoothstep(16.0, 19.5, uT);
    float gap = 1.0;
    for (int i = 0; i < 4; i++) gap *= 1.0 - clear * 0.9 * exp(-pow((r - uGaps[i]) / (0.13 + 0.03 * float(i)), 2.0));
    vec3 col = mix(vec3(0.92, 0.97, 1.0), vec3(0.2, 0.62, 1.0), smoothstep(0.7, 2.4, r));
    col = mix(col, vec3(0.1, 0.2, 0.72), smoothstep(2.4, 4.6, r));
    col = mix(col, vec3(0.36, 0.16, 0.6), smoothstep(4.6, 6.8, r));
    float bright = 1.5 * exp(-r * 0.42) + 0.22;
    float gone = 1.0 - 0.93 * smoothstep(IGN, IGN + 3.5, uT);
    float v = body * fade * gap * bright * grow * gone * (uLayer < 0.5 ? 1.0 : 0.3);
    gl_FragColor = vec4(col * v, 1.0);
  }`.replace(/IGN/g, IGNITE.toFixed(1));

// a planet, lit by the star in the middle
const PLANET_VERT = `varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PLANET_FRAG = `
  varying vec3 vN, vW;
  uniform vec3 uCol;
  uniform float uA;
  void main() {
    float lit = max(0.0, dot(normalize(vN), normalize(-vW)));
    float rim = pow(1.0 - max(0.0, dot(normalize(vN), normalize(cameraPosition - vW))), 2.5);
    float band = 0.86 + 0.14 * sin(vN.y * 17.0 + vN.x * 3.0);
    gl_FragColor = vec4((uCol * (0.14 + 1.05 * lit) * band + vec3(0.35, 0.6, 1.0) * rim * 0.55) * uA, uA);
  }`;

// the middle of it all: the glow of the protostar and the star, its jets with the clouds they blow, and the flash when it lights up
const SKY_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SKY_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect, uRoll;
  uniform vec2 uStar;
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
    vec2 q = (vUv - uStar) * vec2(uAspect, 1.0);
    q = vec2(q.x * cos(uRoll) - q.y * sin(uRoll), q.x * sin(uRoll) + q.y * cos(uRoll)); // (the whole system stands a little askew)
    float r = length(q);
    // the young star: faint red, then orange, then white-blue light
    float born = smoothstep(5.0, 10.0, uT);
    float on = smoothstep(IGN, IGN + 0.35, uT);
    vec3 warm = mix(vec3(0.35, 0.3, 0.9), vec3(0.45, 0.75, 1.0), born);
    vec3 hot = mix(warm, vec3(0.92, 0.97, 1.0), on);
    float beat = 1.0 + 0.1 * sin(uT * (3.0 + born * 6.0)) * (1.0 - on);
    float size = (0.006 + 0.016 * born + 0.016 * on) * beat;
    vec3 col = vec3(0.0);
    col += hot * born * (exp(-r * r / (size * size)) * 1.3 + exp(-r / (size * 2.6)) * 0.55);
    // the jets along the axis of the disk, while it feeds
    float jet = smoothstep(9.5, 11.5, uT) * (1.0 - smoothstep(16.0, 18.5, uT));
    float wob = q.x + 0.006 * sin(abs(q.y) * 70.0 - uT * 14.0);
    float beam = exp(-wob * wob / (0.00004 + q.y * q.y * 0.006)) * exp(-abs(q.y) / 0.26) * smoothstep(0.015, 0.05, abs(q.y));
    col += vec3(0.55, 0.75, 1.0) * beam * jet * (0.55 + 0.7 * noise(vec2(q.x * 60.0, abs(q.y) * 45.0 - uT * 9.0)));
    // the two cloudy lobes the jets blow into the gas around
    vec2 lp = vec2(q.x * 1.5, abs(q.y) - 0.19);
    float puff = fbm(q * 13.0 + vec2(0.0, -sign(q.y) * uT * 0.5) + fbm(q * 7.0) * 2.0);
    float lobe = exp(-dot(lp, lp) / 0.012) * pow(puff, 2.0) * 2.2;
    col += mix(vec3(0.3, 0.1, 0.75), vec3(0.1, 0.6, 0.95), smoothstep(0.35, 0.65, puff)) * lobe * jet;
    // ignition: a flash, a ring of light running outwards, and the rays that stay
    float since = uT - IGN;
    if (since > 0.0) {
      col += vec3(0.85, 0.93, 1.0) * exp(-since * 3.2) * (0.55 + exp(-r * 3.0));
      float ring = r - since * 0.34;
      col += vec3(0.62, 0.78, 1.0) * exp(-ring * ring / (0.0004 + since * 0.002)) * exp(-since * 0.9) * 0.9;
      float shine = on * (0.85 + 0.15 * sin(uT * 2.3));
      float cross = exp(-abs(q.y) / 0.0022) * exp(-abs(q.x) / 0.2) + exp(-abs(q.x) / 0.0022) * exp(-abs(q.y) / 0.16);
      vec2 dir = q / max(r, 1e-4);
      col += vec3(0.85, 0.9, 1.0) * shine * (cross * 0.75 + pow(noise(dir * 19.0 + uT * 0.4), 4.0) * exp(-r / 0.1) * 0.8);
    }
    col *= mix(0.55, 1.0, smoothstep(0.08, 0.3, vUv.y)); // (darker behind the text)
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
  [2.2, 4.6, 7.0, 9.4, 11.8, 14.2, 16.4, 16.9, 17.4, 17.9, 19.4].forEach((at, i) => tone(440 * 2 ** ((i % 8) / 6), at, 2.2, 0.04, "sine", 440 * 2 ** ((i % 8) / 6), 0.02));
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
  renderer.setPixelRatio(Math.min(phone ? 1.6 : 2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  const T = { value: 0 };

  let n = 11;
  const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.1;
  const BLUE = [[0.05, 0.2, 0.62], [0.04, 0.36, 0.72], [0.12, 0.14, 0.5], [0.1, 0.5, 0.75]];
  // lumps of gas round the middle: radius, angle, height (the shader makes the place of it)
  const lumps = Array.from({ length: 9 }, (_, i) => ({ r: 1.2 + rnd() * 6, a: i * 2.4 + rnd(), y: gauss() * 2.6 }));
  const geometry = (count, make) => {
    const bag = { position: [], aCol: [], aSize: [], aAt: [], aSeed: [] };
    for (let i = 0; i < count; i++) {
      const lump = lumps[i % lumps.length];
      const spread = i % 4 === 0 ? 3.4 : 1.25;
      const x = Math.cos(lump.a) * lump.r + gauss() * spread;
      const z = Math.sin(lump.a) * lump.r + gauss() * spread;
      const item = make(i);
      bag.position.push(Math.hypot(x, z), Math.atan2(z, x), lump.y + gauss() * spread);
      bag.aCol.push(...item.col);
      bag.aSize.push(item.size);
      bag.aAt.push(item.at);
      bag.aSeed.push(rnd());
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data] of Object.entries(bag)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, name === "position" || name === "aCol" ? 3 : 1));
    return g;
  };
  const cloudGeo = geometry(phone ? 190 : 380, (i) => ({
    col: (i % 11 === 5 ? [0.45, 0.15, 0.2] : BLUE[Math.floor(rnd() * BLUE.length)]).map((x) => x * 0.8),
    size: 1.6 + rnd() * 2.8,
    at: rnd() * 1.2 - 0.6,
  }));
  const dustGeo = geometry(phone ? 1400 : 3200, () => ({
    col: rnd() < 0.1 ? [1, 0.82, 0.5] : rnd() < 0.5 ? [0.5, 0.72, 1] : [0.9, 0.95, 1],
    size: 0.03 + rnd() * rnd() * 0.12,
    at: rnd() * 2,
  }));
  const tex = cloudTexture();
  const H = { value: 600 };
  const material = (vertexShader, fragmentShader, max) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uT: T, uH: H, uMax: { value: max }, uMap: { value: tex } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const layers = [
    [cloudGeo, material(CLOUD_VERT, NEB_FRAG, phone ? 260 : 520)],
    [dustGeo, material(STARS_VERT, GLINT_FRAG, phone ? 14 : 24)],
  ];
  for (const [g, m] of layers) {
    const points = new THREE.Points(g, m);
    points.frustumCulled = false;
    scene.add(points);
  }

  // the disk, two thin layers over each other
  const gaps = new THREE.Vector4(...PLANETS.map((p) => p[0]));
  const diskGeo = new THREE.PlaneGeometry(16, 16);
  const disks = [0, 1].map((layer) => {
    const m = new THREE.ShaderMaterial({ vertexShader: DISK_VERT, fragmentShader: DISK_FRAG, uniforms: { uT: T, uLayer: { value: layer }, uGaps: { value: gaps } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(diskGeo, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = layer * 0.28;
    scene.add(mesh);
    return m;
  });
  // the planets and their paths
  const ball = new THREE.SphereGeometry(1, 32, 20);
  const ringMat = new THREE.LineBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false });
  const planets = PLANETS.map(([r, size, angle, col]) => {
    const m = new THREE.ShaderMaterial({ vertexShader: PLANET_VERT, fragmentShader: PLANET_FRAG, uniforms: { uCol: { value: new THREE.Vector3(...col) }, uA: { value: 0 } }, transparent: true });
    const mesh = new THREE.Mesh(ball, m);
    mesh.renderOrder = 3;
    const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * 6.2832) * r, 0, Math.sin((i / 128) * 6.2832) * r))), ringMat);
    ring.renderOrder = 2;
    scene.add(ring, mesh);
    return { mesh, m, ring, r, size, angle };
  });

  const skyGeo = new THREE.PlaneGeometry(2, 2);
  const skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uT: T, uAspect: { value: 1 }, uStar: { value: new THREE.Vector2(0.5, 0.56) }, uRoll: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = 1; // (the star shines over the disk, the planets stand in front)
  scene.add(sky);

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
  const title = createTitle(lang, { words: tx.words, styles: [5, 0, 3, 0, 3] });
  root.append(canvas, title.canvas, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    skyMat.uniforms.uAspect.value = w / h;
    H.value = h * renderer.getPixelRatio();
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
  let ended = false;
  const dev = new URLSearchParams(location.search).has("dev");
  const api = { hold: false, seek: (x) => (t = x) };
  if (dev) window.__star = api;
  const centre = new THREE.Vector3();
  const draw = () => {
    T.value = t;
    // the camera comes closer while the cloud falls, then looks more and more from above on the disk and the planets
    const near = THREE.MathUtils.smoothstep(t, 0, 11);
    const above = THREE.MathUtils.smoothstep(t, 13, 22);
    const tall = camera.aspect < 1;
    const far = (tall ? 27 : 19) - (tall ? 6 : 7) * near + (tall ? 3 : 1) * above;
    const tilt = 0.16 + 0.22 * near + 0.2 * above;
    const round = 0.3 + t * 0.018;
    const roll = 0.2 - 0.08 * above;
    camera.position.set(Math.sin(round) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(round) * Math.cos(tilt) * far);
    camera.lookAt(0, -far * 0.04, 0); // (the star a little above the middle: the word stands under it)
    camera.rotateZ(roll);
    skyMat.uniforms.uRoll.value = roll;
    // the planets grow in the disk and circle, the inner ones faster
    planets.forEach((p, i) => {
      const born = THREE.MathUtils.smoothstep(t, 15.8 + i * 0.5, 18.4 + i * 0.5);
      const a = p.angle + (t * 1.1) / p.r ** 1.5;
      p.mesh.position.set(Math.cos(a) * p.r, 0, -Math.sin(a) * p.r);
      p.mesh.scale.setScalar(p.size * (0.2 + 0.8 * born));
      p.m.uniforms.uA.value = born;
      p.mesh.visible = born > 0.01;
    });
    ringMat.opacity = 0.3 * THREE.MathUtils.smoothstep(t, IGNITE + 1, IGNITE + 3.5);
    camera.updateMatrixWorld();
    centre.set(0, 0, 0).project(camera);
    skyMat.uniforms.uStar.value.set(0.5 + centre.x / 2, 0.5 + centre.y / 2);
    renderer.render(scene, camera);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] : 0, k >= 0 ? WORD_AT[k][1] : 0);
    const time = tx.times[t < 5.6 ? 0 : t < 10.4 ? 1 : t < 15.8 ? 2 : t < IGNITE ? 3 : 4];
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
      for (const [g, m] of layers) {
        g.dispose();
        m.dispose();
      }
      tex.dispose();
      diskGeo.dispose();
      ball.dispose();
      ringMat.dispose();
      for (const m of disks) m.dispose();
      for (const p of planets) {
        p.m.dispose();
        p.ring.geometry.dispose();
      }
      skyGeo.dispose();
      skyMat.dispose();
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
