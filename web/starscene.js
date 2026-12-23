// The scene of the station "Sterne" (Entwurf B), painted in one full-screen shader, in four steps: a cold cloud of gas and dust, which falls
// together under its own gravity to a glowing core, flattens to a disk with two jets, and at last shines as a star. An artist's picture, much
// sped up. The times are those of a star like the Sun (NASA: a cloud collapses, a protostar forms after about 100,000 years, the Sun took
// about 50 million years to mature).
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
const IGNITE = 16.5;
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

// the whole picture. q: the screen round the star, in heights of the screen; noise comes from a small random texture, so that a phone keeps up
const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect;
  uniform vec2 uRes;
  uniform sampler2D uNoise;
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
  mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  // one layer of far stars
  vec3 stars(vec2 p, float cells, float few) {
    vec2 g = p * cells, i = floor(g), f = fract(g) - 0.5;
    vec4 h = texture2D(uNoise, (i + 0.5) / 256.0);
    float d = length(f - (h.gb - 0.5) * 0.7);
    float tw = 0.75 + 0.25 * sin(uT * (1.0 + h.a * 3.0) + h.g * 30.0);
    return mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.93, 0.85), h.b) * step(1.0 - few, h.r) * smoothstep(0.11, 0.0, d) * tw * (0.3 + h.a);
  }
  // gas with soft veils, bright threads and dark lanes of dust; size: how wide it lies
  vec3 nebula(vec2 p, vec2 size, out float dust) {
    vec2 s = p * 6.5;
    vec2 w = vec2(fbm(s + vec2(0.0, uT * 0.035)), fbm(s + vec2(5.2, 1.3) - uT * 0.028));
    float n = fbm(s + (w - 0.5) * 4.2);
    vec2 e = (p + (w - 0.5) * 0.24) / size;
    float env = exp(-pow(dot(e, e), 1.6));
    float body = smoothstep(0.3, 0.8, n);
    float thread = pow(1.0 - abs(2.0 * fbm(s * 1.7 + (w - 0.5) * 6.0) - 1.0), 7.0);
    dust = smoothstep(0.5, 0.72, fbm(s * 1.25 + (w.yx - 0.5) * 3.0 + 31.0)) * env;
    vec3 c = mix(vec3(0.035, 0.03, 0.17), vec3(0.03, 0.26, 0.78), body);
    c = mix(c, vec3(0.34, 0.08, 0.55), smoothstep(0.45, 0.72, w.y) * 0.85);
    c = mix(c, vec3(0.2, 0.62, 1.0), smoothstep(0.64, 0.9, n));
    c *= env * (0.25 + 1.5 * body * body);
    c += vec3(0.35, 0.72, 1.0) * thread * env * body * 0.95;
    return c * (1.0 - 0.82 * dust);
  }
  void main() {
    vec2 q = (vUv - vec2(0.5, 0.575)) * vec2(uAspect, 1.0);
    q /= clamp(uAspect * 2.0, 1.0, 1.35); // (a wide screen shows it larger)
    float r = length(q);
    vec2 dir = q / max(r, 1e-4);
    float since = uT - IGN;
    float on = smoothstep(0.0, 0.3, since);
    float fall = smoothstep(4.2, 11.0, uT);
    float born = smoothstep(5.0, 9.0, uT);
    float flatn = smoothstep(9.6, 12.8, uT);

    // the far sky
    vec3 col = stars(q + 3.0, 46.0, 0.09) + stars(q * 1.0 + 7.0, 95.0, 0.07) * 0.6;

    // 1. the cloud: drifting slowly closer, then drawn into the middle in a whirl
    {
      float shrink = 1.0 + fall * 1.5;
      vec2 p = rot(fall * fall * 4.0 * exp(-r * 7.0) + uT * 0.012) * q * shrink * (1.0 - 0.012 * min(uT, 6.0));
      float dust;
      vec3 c = nebula(p, vec2(0.23, 0.205), dust);
      float keep = smoothstep(0.0, 1.6, uT) * (1.0 - 0.82 * flatn) * (1.0 - 0.6 * on);
      col *= 1.0 - dust * keep * 0.9;
      col += c * keep * (1.0 + fall * 0.35);
    }

    // 2. the core: streams of gas wind into a glowing ball
    float core = born * (1.0 - flatn);
    if (core > 0.001) {
      float a = atan(q.y, q.x) + log(r + 0.015) * 2.6 - uT * 0.9;
      vec2 sw = vec2(cos(a), sin(a));
      float arm = pow(fbm(sw * 2.3 + r * 9.0 + uT * 0.25), 3.0) * 5.0;
      col += mix(vec3(0.1, 0.25, 0.9), vec3(0.45, 0.85, 1.0), exp(-r / 0.07)) * arm * exp(-r / 0.085) * core * smoothstep(0.012, 0.05, r);
      float boil = 0.7 + 0.6 * fbm(q * 34.0 + sw * 1.5 - uT * 0.6);
      float ball = 0.022 + 0.026 * born + 0.003 * sin(uT * 4.0);
      col += vec3(0.62, 0.84, 1.0) * exp(-pow(r / ball, 2.0)) * boil * 1.25 * core;
      col += vec3(0.16, 0.36, 0.95) * exp(-r / 0.075) * 0.55 * core;
    }

    // 3. the disk, seen from the side and a little from above, askew, with its two jets
    float disk = smoothstep(9.8, 12.6, uT);
    if (disk > 0.001) {
      vec2 d = rot(-0.2) * q;
      float wide = 1.0 + max(since, 0.0) * 0.16; // (the light of the star pushes it apart)
      float tiltY = mix(0.62, 0.3, smoothstep(10.0, 14.0, uT));
      vec2 pd = vec2(d.x, d.y / tiltY) / wide;
      float rd = length(pd);
      float a = atan(pd.y, pd.x) - uT * 0.11 / (rd + 0.07);
      vec2 sw = vec2(cos(a), sin(a));
      float streak = fbm(sw * 1.9 + rd * vec2(41.0, 33.0));
      float clump = fbm(sw * 3.5 + rd * 14.0 + 11.0);
      float edge = 0.245 + (clump - 0.5) * 0.09;
      float body = smoothstep(edge, edge * 0.62, rd) * smoothstep(0.018, 0.045, rd);
      vec3 dc = mix(vec3(0.95, 0.98, 1.0), vec3(0.24, 0.68, 1.0), smoothstep(0.035, 0.1, rd));
      dc = mix(dc, vec3(0.07, 0.2, 0.75), smoothstep(0.1, 0.17, rd));
      dc = mix(dc, vec3(0.35, 0.13, 0.6), smoothstep(0.17, 0.25, rd));
      float fade = disk * (1.0 - 0.9 * smoothstep(0.0, 3.5, since));
      col *= 1.0 - body * fade * 0.55;
      col += dc * body * (0.2 + 2.3 * pow(streak, 2.2)) * (0.3 + 0.75 * exp(-rd / 0.1)) * fade * 1.25;
      // the far rim stands up as a bank of lit clouds
      vec2 up = vec2(d.x, (d.y - 0.022) / tiltY) / wide;
      float ru = length(up);
      float puff = fbm(vec2(d.x * 34.0 - uT * 0.35, d.y * 52.0));
      float rim = exp(-pow((ru - 0.21 - (puff - 0.5) * 0.09) / 0.028, 2.0)) * smoothstep(-0.02, 0.08, up.y);
      col += mix(vec3(0.16, 0.3, 0.9), vec3(0.65, 0.88, 1.0), smoothstep(0.42, 0.72, puff)) * rim * pow(puff, 2.0) * 1.5 * smoothstep(0.3, 0.14, abs(d.x)) * fade + vec3(0.14, 0.24, 0.8) * rim * puff * 0.4 * fade;
      // the near rim is a dark wall of dust in front of the light, with a bright edge
      vec2 lo = vec2(d.x, (d.y + 0.012) / tiltY) / wide;
      float rl = length(lo);
      float grain = fbm(vec2(d.x * 30.0 + uT * 0.3, d.y * 60.0 + 4.0));
      float wall = smoothstep(0.12, 0.17, rl) * smoothstep(0.27, 0.22, rl + (grain - 0.5) * 0.11) * smoothstep(0.03, -0.06, lo.y);
      col *= 1.0 - wall * fade * 0.93;
      col += vec3(0.02, 0.03, 0.1) * wall * grain * fade;
      col += vec3(0.4, 0.75, 1.0) * exp(-pow((rl - 0.125) / 0.01, 2.0)) * smoothstep(0.0, -0.08, lo.y) * grain * 1.2 * fade;
      // the young star in the middle
      float young = disk * (1.0 - on);
      col += vec3(0.9, 0.96, 1.0) * exp(-pow(r / 0.018, 2.0)) * 1.6 * young + vec3(0.25, 0.55, 1.0) * exp(-r / 0.045) * 0.8 * young;
      // the jets: knots of gas shot out along the axis
      float jet = smoothstep(11.0, 12.6, uT) * (1.0 - smoothstep(0.0, 1.0, since));
      if (jet > 0.001) {
        float h = abs(d.y);
        float x = d.x + 0.007 * sin(h * 55.0 - uT * 9.0) * h * 4.0;
        float reach = 0.05 + 0.4 * smoothstep(11.0, 13.5, uT);
        float along = smoothstep(0.012, 0.05, h) * smoothstep(reach, reach * 0.35, h);
        float knot = 0.3 + 2.2 * pow(fbm(vec2(x * 70.0, h * 38.0 - uT * 7.0 + step(0.0, d.y) * 19.0)), 2.0);
        col += vec3(0.82, 0.93, 1.0) * exp(-pow(x / (0.0028 + h * 0.012), 2.0)) * along * knot * jet * 1.3;
        float veil = fbm(vec2(x * 24.0, h * 17.0 - uT * 2.2) + fbm(d * 15.0) * 2.0);
        col += mix(vec3(0.22, 0.08, 0.7), vec3(0.07, 0.32, 0.95), smoothstep(0.4, 0.65, veil)) * exp(-pow(x / (0.012 + h * 0.19), 2.0)) * along * veil * veil * jet * 1.4;
      }
    }

    // 4. the star: a flash, a wave that sweeps the space free, and a living corona
    if (since > 0.0) {
      float wave = since * 0.21;
      float tear = fbm(dir * 5.0 + r * 8.0);
      float shell = r - wave * (0.8 + 0.4 * tear);
      col += mix(vec3(0.45, 0.2, 0.85), vec3(0.3, 0.8, 1.0), tear) * exp(-shell * shell / (0.0002 + since * 0.0005)) * exp(-since * 0.62) * (0.4 + 2.0 * tear * tear);
      float R = 0.047 * (1.0 + 0.25 * exp(-since * 2.0));
      float flow = fbm(dir * 6.5 + vec2(r * 15.0 - uT * 1.1, r * 9.0));
      float fine = fbm(dir * 15.0 - r * 21.0 + uT * 1.6);
      col += vec3(0.42, 0.66, 1.0) * pow(flow, 3.0) * 6.5 * exp(-max(r - R, 0.0) / 0.055) * on;
      col += vec3(0.85, 0.93, 1.0) * pow(fine, 4.0) * 8.0 * exp(-max(r - R, 0.0) / 0.028) * on;
      col += vec3(0.2, 0.42, 1.0) * exp(-r / 0.11) * 0.5 * on;
      float face = smoothstep(R * 1.04, R * 0.94, r);
      float limb = sqrt(max(0.0, 1.0 - r * r / (R * R)));
      float grain = fbm(q * 125.0 + vec2(uT * 0.7, -uT * 0.5)) - 0.5;
      col = mix(col, vec3(0.8, 0.94, 1.22) * (1.15 + 1.6 * limb + grain * 2.2), face * on);
      col += vec3(1.0, 0.99, 0.96) * exp(-pow(r / (R * 0.75), 2.0)) * 1.2 * on;
      col += vec3(0.75, 0.88, 1.0) * exp(-pow((r - R) / 0.006, 2.0)) * 0.8 * on;
      float cross = exp(-abs(q.y) / 0.0013) * exp(-abs(q.x) / 0.11) + exp(-abs(q.x) / 0.0013) * exp(-abs(q.y) / 0.13);
      col += vec3(0.8, 0.9, 1.0) * cross * 0.45 * on;
      col += vec3(0.86, 0.93, 1.0) * exp(-since * 3.0) * (0.45 + 1.4 * exp(-r / 0.12));
    }

    col = 1.0 - exp(-col * 1.2); // (bright places keep their colour instead of burning out)
    col *= mix(0.45, 1.0, smoothstep(0.1, 0.34, vUv.y)); // (darker behind the text)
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
  renderer.setPixelRatio(Math.min(phone ? 1.3 : 1.6, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  let seed = 11;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uAspect: { value: 1 }, uRes: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(geo, mat);
  quad.frustumCulled = false;
  scene.add(quad);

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
    mat.uniforms.uAspect.value = w / h;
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
  const draw = () => {
    mat.uniforms.uT.value = t;
    renderer.render(scene, camera);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] : 0, k >= 0 ? WORD_AT[k][1] : 0);
    const time = tx.times[t < 5.4 ? 0 : t < 10.6 ? 1 : t < IGNITE ? 2 : 3];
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
      geo.dispose();
      mat.dispose();
      noiseTex.dispose();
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
