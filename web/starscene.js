// The scene of the station "Sterne" (Entwurf B): a cold cloud of gas and dust falls together under its own gravity, turns faster and flattens to
// a disk with two jets, and in its middle a star begins to shine. An artist's picture, much sped up. The times are those of a star like the Sun
// (NASA: a cloud collapses, a protostar forms after about 100,000 years, the Sun took about 50 million years to mature).
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";

const TEXT = {
  de: {
    words: [["WOLKE"], ["SCHWERKRAFT"], ["STERN"]],
    times: ["Eine kalte Wolke aus Gas und Staub", "Nach etwa 100.000 Jahren", "Nach etwa 50 Millionen Jahren"],
    note: "Eine Darstellung, kein Foto. Zeiten für einen Stern wie die Sonne (NASA).",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["CLOUD"], ["GRAVITY"], ["STAR"]],
    times: ["A cold cloud of gas and dust", "After about 100,000 years", "After about 50 million years"],
    note: "An artist's picture, not a photo. Times for a star like the Sun (NASA).",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [0.6, 5.6],
  [6.0, 10.9],
  [11.6, 16.8],
];
const IGNITE = 11;
const END_AT = 15; // the buttons come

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

// the gas: it starts as a lumpy cloud and falls inwards; the closer to the middle, the faster it turns, and it settles into a flat disk. When
// the star lights up, the loose gas far from the disk is blown away.
const GAS_VERT = `
  attribute vec3 aSeed; // radius 0..1, angle, height -1..1
  attribute float aLump;
  uniform float uT, uScale;
  varying vec3 vCol; varying float vA;
  void main() {
    float fall = smoothstep(1.0, 11.0, uT);
    fall = fall * fall * (3.0 - 2.0 * fall);
    float r0 = 1.2 + aSeed.x * 11.0;
    float disk = 0.5 + pow(aSeed.x, 1.4) * 5.2;
    float r = mix(r0, disk, fall);
    float turn = aSeed.y + uT * 0.025 + fall * fall * 9.0 / (0.7 + disk) + max(0.0, uT - 11.0) * 0.9 / (0.6 + disk);
    float y = aSeed.z * mix(r0 * 0.6, 0.06 + disk * 0.05, fall);
    float lump = (1.0 - fall) * aLump;
    vec3 p = vec3(cos(turn) * r + sin(aSeed.y * 3.0) * lump * 2.4, y + cos(aSeed.y * 5.0) * lump * 1.6, sin(turn) * r + sin(aSeed.y * 2.0) * lump * 2.4);
    // blown away by the new star: the grains above and below the disk, and the outer ones
    float wind = smoothstep(11.0, 16.0, uT) * step(0.62, aLump * 0.5 + aSeed.x * 0.5);
    p *= 1.0 + wind * (1.4 + aLump * 2.0);
    float heat = fall * clamp(1.6 - r / 3.2, 0.0, 1.0);
    float lit = smoothstep(11.0, 11.6, uT) * clamp(2.2 - r / 3.0, 0.0, 1.0);
    vec3 cold = mix(vec3(0.34, 0.48, 0.9), vec3(0.85, 0.38, 0.3), aLump);
    vec3 col = mix(cold, vec3(1.0, 0.5, 0.16), heat);
    col = mix(col, vec3(1.0, 0.92, 0.75), max(heat * heat, lit * 0.8));
    vCol = col;
    vA = (0.85 - 0.4 * fall + 0.4 * heat) * (1.0 - wind * 0.85) * smoothstep(0.0, 1.2, uT);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float puff = mix(0.16, 0.075, fall) * (1.0 + 2.6 * step(0.93, aLump) * (1.0 - fall * 0.6));
    gl_PointSize = min(64.0, puff * uScale / max(1.0, -mv.z));
    if (step(0.93, aLump) > 0.5) vA *= 0.35; // (the few big soft puffs stay faint)
  }`;
const GAS_FRAG = `
  varying vec3 vCol; varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = max(0.0, 1.0 - d);
    gl_FragColor = vec4(vCol * vA * a * a, 1.0);
  }`;

// the dim glowing veils of the cloud behind, the star in the middle, its jets and the flash when it lights up
const SKY_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SKY_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect;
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
    float r = length(q);
    float fall = smoothstep(1.0, 11.0, uT);
    // the veils, drawn towards the middle as the cloud falls
    vec2 p = q * (2.4 + fall * 2.2) + vec2(uT * 0.015, 0.0);
    float n = fbm(p + fbm(p * 1.7 + 3.1) * 1.4);
    float veil = pow(max(0.0, n - 0.3), 1.5) * 3.4 * exp(-r * r * (2.0 + fall * 5.0));
    vec3 col = mix(vec3(0.14, 0.24, 0.62), vec3(0.62, 0.18, 0.24), fbm(p * 0.8 + 7.0)) * veil * (1.0 - 0.75 * smoothstep(11.0, 15.0, uT));
    col *= 1.0 - smoothstep(0.55, 0.75, fbm(p * 2.3 + 11.0)) * 0.8; // dark dust lanes
    // the young star: faint red, then orange, then white-blue light
    float born = smoothstep(5.0, 11.0, uT);
    float on = smoothstep(IGN, IGN + 0.35, uT);
    vec3 warm = mix(vec3(0.9, 0.22, 0.06), vec3(1.0, 0.62, 0.22), born);
    vec3 hot = mix(warm, vec3(1.0, 0.95, 0.85), on);
    float beat = 1.0 + 0.1 * sin(uT * (3.0 + born * 6.0)) * (1.0 - on);
    float size = (0.006 + 0.016 * born + 0.016 * on) * beat;
    col += hot * born * (exp(-r * r / (size * size)) * 1.3 + exp(-r / (size * 2.6)) * 0.55);
    // the jets along the axis of the disk, while it feeds
    float jet = smoothstep(7.0, 8.5, uT) * (1.0 - smoothstep(IGN, IGN + 1.2, uT));
    float wob = q.x + 0.006 * sin(abs(q.y) * 70.0 - uT * 14.0);
    float beam = exp(-wob * wob / (0.00004 + q.y * q.y * 0.006)) * exp(-abs(q.y) / 0.2) * smoothstep(0.015, 0.05, abs(q.y));
    col += vec3(0.55, 0.75, 1.0) * beam * jet * (0.55 + 0.7 * noise(vec2(q.x * 60.0, abs(q.y) * 45.0 - uT * 9.0)));
    // ignition: a flash, a ring of light running outwards, and the rays that stay
    float since = uT - IGN;
    if (since > 0.0) {
      col += vec3(1.0, 0.93, 0.82) * exp(-since * 3.2) * (0.55 + exp(-r * 3.0));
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
  [2.2, 4.6, 7.0, 8.6, 9.6, 10.3].forEach((at, i) => tone(440 * 2 ** (i / 6), at, 2.2, 0.04, "sine", 440 * 2 ** (i / 6), 0.02));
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

  const N = phone ? 9000 : 22000;
  const seed = new Float32Array(N * 3);
  const lump = new Float32Array(N);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const arm = Math.floor(rnd() * 5);
    seed.set([rnd() ** 0.8, arm * 1.2566 + (rnd() + rnd() - 1) * 1.3, (rnd() + rnd() + rnd() - 1.5) / 1.5], i * 3);
    lump[i] = rnd();
  }
  const gasGeo = new THREE.BufferGeometry();
  gasGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  gasGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
  gasGeo.setAttribute("aLump", new THREE.BufferAttribute(lump, 1));
  const gasMat = new THREE.ShaderMaterial({ vertexShader: GAS_VERT, fragmentShader: GAS_FRAG, uniforms: { uT: T, uScale: { value: 600 } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const gas = new THREE.Points(gasGeo, gasMat);
  gas.frustumCulled = false;

  const skyGeo = new THREE.PlaneGeometry(2, 2);
  const skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uT: T, uAspect: { value: 1 }, uStar: { value: new THREE.Vector2(0.5, 0.56) } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  scene.add(gas, sky);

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
  const title = createTitle(lang, { words: tx.words, styles: [4, 0, 5] });
  root.append(canvas, title.canvas, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    skyMat.uniforms.uAspect.value = w / h;
    gasMat.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.9;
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
    // the camera looks down on the disk and comes closer; on a tall screen it stands further back
    const near = Math.min(1, t / 14);
    const far = (camera.aspect < 1 ? 25 : 18) - 8 * near * near * (3 - 2 * near);
    const tilt = 0.2 + 0.24 * near;
    const round = 0.3 + t * 0.02;
    camera.position.set(Math.sin(round) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(round) * Math.cos(tilt) * far);
    camera.lookAt(0, -far * 0.04, 0); // (the star a little above the middle: the word stands under it)
    camera.updateMatrixWorld();
    centre.set(0, 0, 0).project(camera);
    skyMat.uniforms.uStar.value.set(0.5 + centre.x / 2, 0.5 + centre.y / 2);
    renderer.render(scene, camera);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] : 0, k >= 0 ? WORD_AT[k][1] : 0);
    const time = tx.times[t < 6 ? 0 : t < IGNITE ? 1 : 2];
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
      gasGeo.dispose();
      gasMat.dispose();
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
