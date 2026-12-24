// The scene of the station "Sterne" (Entwurf B): one and the same gas all the way through, drawn as a volume (a ray per pixel walks through it).
// A cold cloud drifts, is drawn inwards from the inside out and winds itself into spirals, flattens to a thick disk with two jets, and the light
// of the star in its middle at last blows it away. Nothing is faded in as a new picture: the same noise field is squeezed and twisted.
// An artist's picture, much sped up. The times are those of a star like the Sun (NASA: a cloud collapses, a protostar forms after about
// 100,000 years, the Sun took about 50 million years to mature).
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { NEB_FRAG, cloudTexture } from "./bigbangfilm.js"; // the fluffy blue clouds of the film

const TEXT = {
  de: {
    words: [["WOLKE"], ["SCHWERKRAFT"], ["SCHEIBE"], ["STERN"]],
    times: ["Eine kalte Wolke aus Gas und Staub", "Nach etwa 100.000 Jahren", "Nach etwa 1 Million Jahren", "Die Geburt dauert etwa 50 Millionen Jahre"],
    note: "Eine Darstellung, kein Foto. Zeiten für einen Stern wie die Sonne (NASA).",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    again: "Noch einmal",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["CLOUD"], ["GRAVITY"], ["DISK"], ["STAR"]],
    times: ["A cold cloud of gas and dust", "After about 100,000 years", "After about 1 million years", "The birth takes about 50 million years"],
    note: "An artist's picture, not a photo. Times for a star like the Sun (NASA).",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    again: "Play again",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [0.6, 5.2],
  [5.6, 10.4],
  [10.8, 15.8],
  [20.2, 23.8], // STERN comes only when it has grown quiet
];
const IGNITE = 16;
const END_AT = 23.4; // the buttons come

export const CSS = `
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
.st-scene .st-row{display:flex;justify-content:center;align-items:center;gap:12px}
.st-scene .st-again{width:40px;height:40px;flex:none;padding:0;border-radius:50%;border:1px solid rgba(201,216,238,.35);background:rgba(6,16,31,.5);color:#c9d8ee;font-size:20px;line-height:1}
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
    float wide = mix(mix(1.46, 0.6, all_), 0.94, flatn); // (at first wide and airy)
    float high = mix(mix(1.02, 0.46, all_), 0.03 + 0.14 * R, flatn);
    float ragged = 1.0 + (noise(p * 2.1 + 5.0) - 0.5) * 1.5 * (1.0 - flatn);
    float env = smoothstep(1.12, 0.5, length(vec2(R / wide, p.y / mix(1.0, 3.0, flatn))) * ragged) * exp(-pow(p.y / high, 2.0));
    // at first it is smoke: thickest inside, thinning away to nothing, with no rim anywhere
    float airy = (1.0 - all_) * (1.0 - flatn);
    // (bent and torn by noise, so that it trails off in long wisps and never makes a ball)
    vec3 q = p + (vec3(noise(p * 1.5 + 2.0), noise(p * 1.5 + 9.0), noise(p * 1.5 + 17.0)) - 0.5) * 1.3 * airy;
    float out_ = length(vec3(q.x * 0.92, q.y * 1.2, q.z * 1.08));
    float smoke = pow(1.0 - smoothstep(0.0, 1.62, out_ * (1.0 + (noise(q * 3.1 + 5.0) - 0.5) * 0.9)), 1.3) * smoothstep(1.6, 0.9, length(p));
    smoke *= 0.15 + 2.6 * smoothstep(0.3, 0.75, noise(q * 2.4 + 31.0)); // (thick here, almost nothing there)
    env = mix(env, smoke, airy);
    hue = 0.0;
    if (env < 0.004) return 0.0;
    
    // back to where this gas came from
    float turn = k * 1.5 / (R + 0.5) + uT * 0.06 + flatn * max(uT - 11.0, 0.0) * 0.12 / (R + 0.25);
    float c = cos(turn), s = sin(turn);
    vec3 from = vec3(c * p.x + s * p.z, p.y * mix(1.0, 3.2, flatn), c * p.z - s * p.x) * mix(1.0, 1.4, k);
    vec3 x = from * mix(1.9, 2.3, all_) + vec3(3.1, 7.7, 1.9);
    x += (noise(x * 1.3 + uT * 0.05) - 0.5) * mix(1.1, 2.4, airy); // (drawn out into wisps)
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
    float d = env * smoothstep(mix(mix(0.46, 0.24, airy), 0.38, flatn), mix(mix(0.95, 1.15, airy), 0.8, flatn), n + (0.12 - fray * 0.5) * (1.0 - flatn)) * mix(mix(mix(0.34, 0.55, all_), 1.1, k), 2.8, flatn);
    // the light of the star opens a hole and drives the rest away
    float hit = max(uT - IGN - R * 0.7, 0.0);
    float hole = 0.06 + hit * 0.17;
    d *= smoothstep(hole - 0.05, hole + 0.12, length(p)) * exp(-hit * 0.28);
    d += d * 1.6 * exp(-pow((length(p) - hole - 0.1) / 0.09, 2.0)) * step(0.001, hit);
    // the young star clears a hollow round itself, so that it can be seen
    float open_ = smoothstep(6.5, 11.0, uT);
    return d * smoothstep(mix(0.035, 0.16, open_), mix(0.11, 0.42, open_), length(p));
  }
  // the light of a star like the Sun: the same light and shade as the blue one, turned yellow-white
  uniform float uWarm;
  vec3 tint(vec3 c, float w) { return mix(c, vec3(c.b, mix(c.g, c.b, 0.7), mix(c.g, c.b, 0.12)), w); }
  void main() {
    float warm = uWarm * smoothstep(7.5, 11.5, uT);
    vec2 ndc = (vUv - uStar) * 2.0;
    vec3 rd = normalize(uFwd + uRight * ndc.x * uLens.x + uUp * ndc.y * uLens.y);
    vec3 col = vec3(0.0);
    float T = 1.0;
    float born = smoothstep(3.5, 12.0, uT);
    float since = uT - IGN;
    float on = smoothstep(0.0, 0.5, since);
    float clear_ = smoothstep(1.6, 4.2, since);
    float ball = smoothstep(0.7, 1.5, since);
    float jet = smoothstep(10.2, 12.0, uT) * (1.0 - smoothstep(0.0, 1.2, since));
    vec3 starlight = mix(vec3(0.45, 0.4, 1.0), vec3(0.62, 0.85, 1.0), born) * born * (0.55 + 1.5 * on);
    starlight = tint(starlight, warm);
    float beat = 1.0 + 0.09 * sin(uT * (2.5 + born * 4.0)) * (1.0 - on);
    float size = (0.02 + 0.03 * born) * beat;

    // the star in the making: first a loose churning knot of hot gas, then denser, rounder, and at last with a surface
    float gather = smoothstep(6.0, 11.0, uT);
    float calm = smoothstep(9.0, IGN + 1.6, uT);
    float Rs = mix(0.29, 0.14, smoothstep(7.0, IGN + 0.8, uT));
    float ragged = mix(1.1, 0.05, calm);
    float b = dot(uEye, rd), c0 = dot(uEye, uEye);

    // the stretch of the ray that lies in the gas
    float disc = b * b - (c0 - mix(3.6, 1.96, smoothstep(3.0, 10.0, uT)));
    if (disc > 0.0) {
      float t0 = max(-b - sqrt(disc), 0.0), t1 = -b + sqrt(disc);
      float top = mix(mix(1.35, 1.0, smoothstep(3.0, 10.0, uT)), 0.34, smoothstep(10.0, 15.0, uT));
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
        if (gather > 0.0 && ball < 1.0 && r < Rs * (1.0 + ragged)) {
          float turn = uT * 0.9 + 0.35 / (r + 0.08) * (1.0 - calm);
          float c = cos(turn), s = sin(turn);
          vec3 w = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
          float churn = noise(w * mix(9.0, 17.0, calm) + vec3(0.0, uT * 0.7, 0.0)) * 0.65 + noise(w * mix(21.0, 41.0, calm) - uT * 1.1) * 0.35;
          float edge = r - Rs * (1.0 + (churn - 0.5) * ragged * 2.4);
          float body = (1.0 - smoothstep(-0.015, mix(0.11, 0.012, calm), edge)) * gather * (1.0 - ball);
          if (body > 0.003) {
            float limb = max(0.0, dot(p / max(r, 1e-3), -rd));
            vec3 heat = mix(vec3(0.25, 0.22, 0.95), vec3(0.45, 0.72, 1.0), smoothstep(7.0, 13.0, uT));
            heat = mix(heat, vec3(0.8, 0.92, 1.15), on);
            float tone = max(0.0, mix(0.55, 1.15, on) + (churn - 0.5) * mix(3.2, 2.3, on) + 1.6 * exp(-r / (Rs * 0.55)) * (1.0 - on));
            heat = mix(heat, vec3(1.0, 0.97, 0.95), exp(-r * r / (Rs * Rs * 0.3)) * (1.0 - on));
            vec3 glowing = tint(heat, warm) * tone * mix(1.0 + gather * 0.7, 0.34 + 0.85 * pow(limb, 0.6), on);
            float a = 1.0 - exp(-body * st * mix(14.0, 90.0, calm));
            col += T * a * glowing;
            T *= 1.0 - a;
          }
        }
        // the wreath of the lit star: tongues of light standing out from the ball on all sides
        if (on > 0.0 && r > Rs && r < 0.8) {
          float long_ = 0.35 + 2.4 * smoothstep(0.32, 0.72, noise(p / r * 2.4 + 31.0)); // (short on one side, long on another)
          float tongue = noise(p / r * 5.5 + vec3(0.0, uT * 0.25, r * 5.0 - uT * 1.4));
          float fine_ = noise(p / r * 13.0 + vec3(r * 9.0 - uT * 2.2));
          col += T * tint(vec3(0.45, 0.7, 1.0), warm) * (pow(tongue, 4.0) * 1.3 + pow(fine_, 5.0)) * exp(-(r - Rs) / (0.075 * long_)) * (1.0 - smoothstep(0.62, 0.8, r)) * st * 34.0 * on * (1.0 - ball);
        }
        // the heart that begins to glow where the gas gathers
        col += T * tint(mix(vec3(0.25, 0.5, 1.0), vec3(0.85, 0.95, 1.0), exp(-r / 0.05)), warm) * exp(-r / 0.085) * st * 5.0 * smoothstep(4.0, 8.5, uT) * (1.0 - smoothstep(10.0, 13.0, uT));
        // the glow round the star shines through thin gas and is hidden by thick
        col += T * starlight * exp(-r / size) * st * 5.0 * born * (1.0 - ball);
        if (jet > 0.001) {
          float h = abs(p.y);
          vec2 axis = p.xz - 0.05 * h * vec2(sin(h * 13.0 - uT * 5.0), cos(h * 13.0 - uT * 5.0));
          float reach = 0.15 + 1.1 * smoothstep(10.2, 13.5, uT);
          float wide = 0.012 + h * 0.075;
          float near = exp(-dot(axis, axis) / (wide * wide));
          if (near > 0.01 && h < reach) {
            float knot = noise(vec3(p.x * 16.0, h * 13.0 - uT * 6.5, p.z * 16.0));
            col += T * tint(mix(vec3(0.8, 0.92, 1.0), vec3(0.12, 0.3, 1.0), smoothstep(0.05, 0.75, h)), warm) * near * knot * knot * smoothstep(reach, reach * 0.3, h) * smoothstep(0.03, 0.1, h) * jet * st * 34.0;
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
          lit += tint(mix(vec3(0.2, 0.45, 1.0), vec3(0.8, 0.93, 1.0), exp(-r * r * 30.0)), warm) * exp(-r * r * 9.0) * 3.2 * born * (1.0 - smoothstep(8.5, 12.0, uT)); // (a glowing heart in the densest part)
          lit += vec3(0.45, 0.8, 1.0) * pow(shade, 6.0) * 0.3 * (1.0 - born); // (lit edges)
          lit = mix(lit, tint(vec3(0.75, 0.9, 1.0), warm) * (0.4 + shade), min(near * near * 0.55, 0.85));
          float a = 1.0 - exp(-d * st * 14.0);
          col += T * a * lit * smoothstep(0.0, 1.6, uT);
          T *= 1.0 - a;
        }
        t += st;
      }
    }
    // the finished star: a sharp round ball with a seething surface, a thin bright rim, loops of gas and an uneven wreath
    if (ball > 0.0) {
      col *= mix(1.0, 0.3, clear_);
      float RS = mix(0.135, 0.215, smoothstep(0.9, 4.2, since));
      float away = sqrt(max(c0 - b * b, 0.0)); // (how far the ray passes from the middle)
      vec3 nearest = normalize(uEye - rd * b);
      float swirl = uT * 0.09;
      float cs = cos(swirl), sn = sin(swirl);
      // the wreath round it
      if (away > RS * 0.96) {
        vec3 d3 = vec3(cs * nearest.x + sn * nearest.z, nearest.y, cs * nearest.z - sn * nearest.x);
        float out_ = away - RS;
        float long_ = 0.3 + 2.2 * smoothstep(0.32, 0.72, noise(d3 * 2.6 + 31.0));
        float tongue = noise(d3 * 7.0 + vec3(0.0, out_ * 4.0 - uT * 0.5, 0.0));
        float fine_ = noise(d3 * 19.0 + vec3(out_ * 7.0 - uT * 0.8));
        vec3 wreath = vec3(0.3, 0.58, 1.0) * (pow(tongue, 3.0) * 1.5 + pow(fine_, 4.0)) * exp(-out_ / (0.05 * long_))
                    + vec3(0.55, 0.8, 1.0) * (exp(-out_ / 0.012) * 1.3 + exp(-out_ / 0.07) * 0.35);
        // loops of glowing gas standing on the rim
        float place = smoothstep(0.52, 0.74, noise(d3 * 4.0 + 61.0));
        float flame = noise(d3 * 15.0 + vec3(0.0, out_ * 22.0 - uT * 0.9, 0.0)) * 0.7 + noise(d3 * 31.0 + vec3(out_ * 30.0 - uT * 1.3)) * 0.3;
        wreath += vec3(0.55, 0.78, 1.0) * pow(flame, 3.0) * place * exp(-out_ / 0.028) * 3.2;
        col += tint(wreath, warm) * ball * smoothstep(RS * 0.96, RS * 1.01, away);
      }
      if (away < RS * 1.01) {
        vec3 n = normalize(uEye + rd * (-b - sqrt(max(RS * RS - away * away, 0.0))));
        float facing = clamp(dot(n, -rd), 0.0, 1.0);
        vec3 m = vec3(cs * n.x + sn * n.z, n.y, cs * n.z - sn * n.x);
        m += (vec3(noise(m * 9.0 + uT * 0.12), noise(m * 9.0 + 9.0 - uT * 0.1), noise(m * 9.0 + 17.0)) - 0.5) * 0.07; // (the surface seethes)
        // thousands of small bright cells with dark seams between them, as on the Sun
        float cells = abs(2.0 * noise(m * 38.0 + vec3(0.0, uT * 0.5, 0.0)) - 1.0);
        float grains = noise(m * 80.0 - uT * 0.7);
        float spot = smoothstep(0.74, 0.84, noise(m * 6.5 + 77.0));
        float hot = smoothstep(0.62, 0.86, noise(m * 9.0 + 23.0 + uT * 0.1)) * (0.4 + noise(m * 30.0));
        float tone = 0.62 + (cells - 0.35) * 0.7 + (grains - 0.5) * 0.5 + (noise(m * 5.0 + 5.0) - 0.5) * 0.3;
        tone = max(0.0, tone * (1.0 - spot * 0.7) + hot * 0.55) * (0.55 + 0.6 * pow(facing, 0.5));
        vec3 surf = mix(vec3(0.05, 0.2, 0.75), vec3(0.34, 0.66, 1.0), smoothstep(0.15, 0.75, tone));
        surf = mix(surf, vec3(0.92, 0.97, 1.0), smoothstep(0.7, 1.25, tone));
        surf *= 0.55 + tone * 1.35;
        surf += vec3(0.45, 0.75, 1.0) * pow(1.0 - facing, 2.5) * 1.3;
        surf = mix(vec3(0.75, 0.88, 1.0) * (1.2 + pow(facing, 0.5)), surf, smoothstep(1.0, 3.0, since)); // (it comes out of the glare white and cools to blue)
        col = mix(col, tint(surf, warm), ball * (1.0 - smoothstep(RS * 0.985, RS * 1.008, away)));
      }
    }
    // the shock front: it races outward and out of the picture. A sharp bright rim ahead, knots and fingers of gas behind it, then darkness
    if (since > 0.0 && since < 4.6) {
      float reach = 0.14 + since * 0.95;
      float thick = 0.035 + since * 0.03;
      float outer = reach * 1.3 + thick, inner = max(reach * 0.7 - thick * 5.0, 0.0);
      float od = b * b - (c0 - outer * outer);
      if (od > 0.0) {
        float a0 = -b - sqrt(od), a1 = -b + sqrt(od);
        float id = b * b - (c0 - inner * inner);
        // only the stretches near the shell are walked: the near side and the far side
        for (int side = 0; side < 2; side++) {
          if (side == 1 && id <= 0.0) break;
          float from_ = max(side == 0 ? a0 : -b + sqrt(id), 0.0);
          float to_ = side == 1 ? a1 : (id > 0.0 ? -b - sqrt(id) : a1);
          if (to_ <= from_) continue;
          float step_ = (to_ - from_) / 24.0;
          float at = from_ + step_ * fract(sin(dot(gl_FragCoord.xy, vec2(39.3468, 11.135))) * 24634.6345);
          for (int i = 0; i < 24; i++) {
            vec3 p = uEye + rd * at;
            float r = length(p);
            vec3 way = p / max(r, 1e-3);
            float bulge = noise(way * 2.3 + 7.0) - 0.5, crinkle = noise(way * 7.0 + 19.0) - 0.5, tiny = noise(way * 19.0 + 3.0) - 0.5;
            float behind = reach * (1.0 + bulge * 0.42 + crinkle * 0.17 + tiny * 0.06) - r;
            if (behind > -thick && behind < thick * 5.0) {
              float u = behind / thick;
              float rim = exp(-u * u * (u < 0.0 ? 9.0 : 2.2));
              float trail = smoothstep(0.0, 0.6, u) * exp(-u * 0.75);
              vec3 grown = p / (0.4 + since * 0.6); // (the details grow with the shell)
              float thread = 1.0 - abs(2.0 * noise(grown * 9.0 + 3.0) - 1.0);
              float fine_ = 1.0 - abs(2.0 * noise(grown * 23.0 - 5.0) - 1.0);
              float grain = mix(0.5, noise(grown * 47.0 + 11.0), exp(-since * 1.6)); // (grain and knots smooth out as it flies off, or they twinkle like stars)
              float finger = noise(way * 17.0 + vec3(0.0, 0.0, r * 2.0)); // (drawn out along the way it flies)
              float knot = pow(noise(grown * 15.0 + 29.0), 10.0) * 9.0 * exp(-since * 1.3);
              float uneven = 0.12 + 1.6 * smoothstep(0.3, 0.72, noise(way * 3.1 + 41.0)); // (strong here, weak there: never a pattern)
              float e = rim * (0.35 + pow(thread, 5.0) * 1.5 + pow(fine_, 6.0) * 1.2 * exp(-since * 0.5) + knot) * (0.5 + grain)
                      + trail * (pow(finger, 6.0) * 2.4 + knot * 0.6 + pow(fine_, 10.0) * exp(-since * 1.3)) * (0.4 + grain) * 0.8;
              float edge_ = 1.0 - abs(dot(way, rd)); // (seen through, the middle is thin and the rim stands out bright)
              e *= uneven * (0.07 + 1.5 * edge_ * edge_) * exp(-since * 0.45) * (1.0 - smoothstep(3.2, 4.5, since));
              vec3 hot = mix(vec3(0.08, 0.3, 1.0), vec3(0.5, 0.78, 1.0), rim);
              hot = mix(hot, vec3(0.97, 0.99, 1.0), clamp(rim * rim * exp(-since * 0.5) + exp(-since * 3.0), 0.0, 1.0));
              hot = mix(hot, vec3(0.55, 0.14, 0.95), smoothstep(1.2, 3.5, u) * 0.8);
              col += hot * e * step_ * 5.0 * smoothstep(0.05, 0.6, at);
            }
            at += step_;
          }
        }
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
    float R = mix(R0 * mix(1.25, 0.55, all_), 0.12 + R0 * 0.72, flatn);
    y = mix(y * mix(1.28, 0.55, all_), y * 0.07, flatn);
    a += k * 1.5 / (R + 0.5) + uT * 0.06 + flatn * max(uT - 11.0, 0.0) * 0.12 / (R + 0.25);
    float alpha = smoothstep(0.0, 1.6, uT + aSeed);
    float since = uT - IGN;
    if (aKind > 0.5) {
      // falling in along a spiral
      float c = fract(uT * 0.2 + aSeed * 7.0);
      float from = 0.55 + aSeed * 0.35;
      R = mix(from, 0.07, c * c);
      a = position.y + c * c * 7.0 + uT * 0.1;
      y = position.z * 0.12 * (1.0 - c);
      alpha *= smoothstep(6.0, 8.5, uT) * (1.0 - smoothstep(-0.5, 0.3, since)) * smoothstep(0.0, 0.15, c) * (1.0 - smoothstep(0.9, 1.0, c)) * 1.6;
    }
    vec3 p = vec3(cos(a) * R, y, sin(a) * R);
    // what comes to the middle goes into the star; packed closer, each gives less light (or it burns out to a white patch)
    if (aKind < 0.5) alpha *= mix(1.0, smoothstep(0.14, 0.55, length(p)), smoothstep(5.5, 9.5, uT)) * mix(aSize > 0.2 ? 0.66 : 1.0, 0.55, all_); // (the puffs lighter, the lights as they were)
    if (aKind < 0.5 && aSize > 0.2) alpha *= mix(1.0 - smoothstep(0.3, 1.15, length(p)), 1.0, all_); // (and fading away outward)
    float hit = max(since - R * 0.7, 0.0);
    p *= 1.0 + hit * (0.2 + aSeed * 0.35);
    alpha *= exp(-hit * 0.45) * (1.0 - smoothstep(IGN + 1.0, IGN + 3.2, uT));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = alpha * smoothstep(0.7, 2.2, -mv.z) * uBig;
    vC = aCol;
    vSeed = aSeed;
    gl_PointSize = clamp(aSize * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 1.4, uMax);
    gl_Position = projectionMatrix * mv;
  }`.replace(/IGN/g, IGNITE.toFixed(1));

// a light deep in the cloud: a soft glow without any rays
const LIGHT_FRAG = `
  precision highp float;
  uniform float uT;
  varying vec3 vC; varying float vA, vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = exp(-d * d * 28.0) * 0.8 + pow(max(0.0, 1.0 - d), 2.6) * 0.45;
    gl_FragColor = vec4(vC * glow * vA * (0.85 + 0.15 * sin(uT * (0.8 + vSeed) + vSeed * 20.0)), 1.0);
  }`;

// lumps of fluff, and the lights in them: radius, angle, height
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
    const item = make(i, rnd);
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
  // the light of a star like the Sun: the same light and shade as the blue one, turned yellow-white
  uniform float uWarm;
  vec3 tint(vec3 c, float w) { return mix(c, vec3(c.b, mix(c.g, c.b, 0.7), mix(c.g, c.b, 0.12)), w); }
  void main() {
    vec2 q = (vUv - uStar) * vec2(uAspect, 1.0);
    float r = length(q);
    vec2 dir = q / max(r, 1e-4);
    float since = uT - IGN;
    float on = smoothstep(0.0, 0.5, since) * (1.0 - smoothstep(1.8, 3.6, since));
    vec4 vol = texture2D(uVol, vUv);
    vec3 col = vec3(0.0);
    col = col * vol.a + vol.rgb;
    // (nothing of the first cloud may be cut off by the edge of the screen)
    col *= mix(smoothstep(0.0, 0.22, min(vUv.x, 1.0 - vUv.x)), 1.0, smoothstep(3.0, 10.0, uT));
    if (since > 0.0) {
      float grow = smoothstep(0.0, 2.0, since);
      float flow = fbm(dir * 6.5 + vec2(r * 15.0 - uT * 1.1, r * 9.0));
      float fine = fbm(dir * 15.0 - r * 21.0 + uT * 1.6);
      float R = 0.036;
      float long_ = 0.3 + 2.9 * smoothstep(0.3, 0.75, noise(dir * 2.4 + vec2(uRound * 1.5, 4.0)));
      col += tint(vec3(0.4, 0.66, 1.0), uWarm) * pow(flow, 3.0) * 1.7 * exp(-max(r - R, 0.0) / ((0.02 + 0.04 * grow) * long_)) * smoothstep(R * 0.7, R * 1.2, r) * on;
      col += tint(vec3(0.85, 0.93, 1.0), uWarm) * pow(fine, 4.0) * 0.9 * exp(-max(r - R, 0.0) / ((0.01 + 0.018 * grow) * long_)) * smoothstep(R * 0.7, R * 1.1, r) * on;
      col += vec3(1.0, 0.99, 0.97) * exp(-pow(r / (R * 0.8), 2.0)) * 0.3 * on;
      col += tint(vec3(0.86, 0.93, 1.0), uWarm) * exp(-since * 3.0) * on * (0.2 + 1.2 * exp(-r / 0.11));
    }
    if (since > 0.0) {
      vec3 spill = vec3(0.0);
      for (int i = 0; i < 24; i++) {
        float a = float(i) * 2.39996;
        float far_ = 0.008 + 0.0055 * float(i);
        spill += max(texture2D(uVol, vUv + vec2(cos(a) / uAspect, sin(a)) * far_).rgb - 0.3, 0.0);
      }
      col += spill / 24.0 * 0.5 * on * exp(-since * 0.9);
      col += tint(vec3(0.75, 0.86, 1.0), uWarm) * smoothstep(0.0, 0.07, since) * exp(-since * 3.2) * (0.06 + 1.6 * exp(-r * r / 0.018));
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
  tone(55, 0, IGNITE - 0.6, 0.22, "sine", 110, 3);
  tone(82.4, 1, IGNITE - 1.6, 0.1, "triangle", 196, 4);
  tone(220, 6, IGNITE - 6.6, 0.05, "sine", 660, 3.5);
  [2.2, 4.6, 7.0, 9.4, 11.8].forEach((at, i) => tone(440 * 2 ** ((i % 8) / 6), at, 2.2, 0.04, "sine", 440 * 2 ** ((i % 8) / 6), 0.02));
  tone(70, IGNITE, 4.5, 0.65, "sine", 24, 0.03);
  // the rumble: brown noise, like thunder far down, whose highs die away first
  const length = ac.sampleRate * 7;
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const rumble = ac.createBufferSource();
  rumble.buffer = buffer;
  const low = ac.createBiquadFilter();
  low.type = "lowpass";
  const swell = ac.createGain();
  const t0 = ac.currentTime + IGNITE;
  low.frequency.setValueAtTime(2400, t0);
  low.frequency.exponentialRampToValueAtTime(90, t0 + 4);
  swell.gain.setValueAtTime(0.0001, ac.currentTime);
  swell.gain.setValueAtTime(0.0001, t0);
  swell.gain.exponentialRampToValueAtTime(1.1, t0 + 0.04);
  swell.gain.exponentialRampToValueAtTime(0.0001, t0 + 6.5);
  rumble.connect(low).connect(swell).connect(master);
  rumble.start(t0);
  [261.6, 392, 523.3, 659.3, 784].forEach((f, i) => tone(f, IGNITE + 0.1 + i * 0.12, 8, 0.07, "sine", f, 0.3));
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, IGNITE + 2 + i * 1.3, 2.5, 0.025, "sine", f, 0.02));
  return { ac, master };
}

// noise for three directions out of a flat picture: green is red, moved by (37, 17), the step from one slice to the next
function noiseTexture() {
  let seed = 11;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

// The last picture of this scene, still alive, for the scene that follows (galaxyscene.js): the same shaders, the same noise, the same view.
// age: seconds since it was taken over; away: 0 where it stood, 1 and more far off (24 times smaller for every 1); fade: how strongly it lies over the picture.
export function endStar(renderer, phone) {
  const noiseTex = noiseTexture();
  const vec = () => ({ value: new THREE.Vector3() });
  const T = { value: 0 };
  const uStar = { value: new THREE.Vector2(0.5, 0.57) };
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 74 : 100 }, vertexShader: QUAD_VERT, // (by then the gas has gone, so the walk through it is left out: only the ball and its wreath are drawn, which costs little)
  fragmentShader: VOLUME_FRAG.replace(/IGN/g, IGNITE.toFixed(1)).replace("if (disc > 0.0) {", "if (false) {"), uniforms: { uT: T, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uStar, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: SHOW_FRAG.replace("uniform float uT, uAspect, uRound;", "uniform float uT, uAspect, uRound, uFade;").replace("gl_FragColor = vec4(col, 1.0);", "gl_FragColor = vec4(col, uFade);"), uniforms: { uT: T, uAspect: { value: 1 }, uRound: { value: 0 }, uFade: { value: 1 }, uStar, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, transparent: true, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
  const draw = ({ age, away, fade, fine, yaw, pitch }) => {
    const w = Math.round(innerWidth * fine), h = Math.round(innerHeight * fine);
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    const t = END_AT + 0.6 + age;
    T.value = t;
    const far = 4.9 * (innerWidth < innerHeight ? 1 : 0.7) * 0.52;
    const tilt = 0.35 + pitch, round = 0.2 + t * 0.07 + yaw;
    const u = volMat.uniforms;
    u.uEye.value.set(Math.sin(round) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(round) * Math.cos(tilt) * far);
    u.uFwd.value.copy(u.uEye.value).negate().normalize();
    u.uRight.value.crossVectors(u.uFwd.value, new THREE.Vector3(0, 1, 0)).normalize();
    u.uUp.value.crossVectors(u.uRight.value, u.uFwd.value);
    u.uRight.value.applyAxisAngle(u.uFwd.value, -0.2);
    u.uUp.value.applyAxisAngle(u.uFwd.value, -0.2);
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    // (far off is a wider lens here, not a farther eye: from very far the small ball could no longer be worked out exactly)
    u.uLens.value.set(half * (innerWidth / innerHeight), half).multiplyScalar(Math.pow(24, away));
    showMat.uniforms.uAspect.value = innerWidth / innerHeight;
    showMat.uniforms.uRound.value = round;
    showMat.uniforms.uFade.value = fade;
    quad.material = volMat;
    renderer.setRenderTarget(target);
    renderer.render(paint, flat);
    quad.material = showMat;
    renderer.setRenderTarget(null);
    renderer.render(paint, flat);
  };
  return { draw, dispose: () => [geo, volMat, showMat, noiseTex, target].forEach((x) => x.dispose()) };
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
  const noiseTex = noiseTexture();
  const T = { value: 0 };
  const star = { value: new THREE.Vector2(0.5, 0.57) };
  const vec = () => ({ value: new THREE.Vector3() });
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 74 : 100 }, vertexShader: QUAD_VERT, fragmentShader: VOLUME_FRAG.replace(/IGN/g, IGNITE.toFixed(1)), uniforms: { uT: T, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uWarm: { value: 1 }, uStar: star, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: SHOW_FRAG, uniforms: { uT: T, uAspect: { value: 1 }, uRound: { value: 0 }, uWarm: { value: 1 }, uStar: star, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
  const puffTex = cloudTexture();
  const H = { value: 800 };
  const flow = (fragmentShader, max, big) =>
    new THREE.ShaderMaterial({ vertexShader: FLOW_VERT, fragmentShader, uniforms: { uT: T, uH: H, uMax: { value: max }, uBig: { value: big }, uMap: { value: puffTex } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const BLUE = [[0.05, 0.2, 0.62], [0.04, 0.36, 0.72], [0.12, 0.14, 0.5], [0.1, 0.5, 0.75], [0.3, 0.1, 0.55]];
  const puffGeo = lumpsOfStars(phone ? 210 : 420, 0.17, (i, rnd) => ({ col: (i % 13 === 5 ? [0.45, 0.17, 0.3] : BLUE[Math.floor(rnd() * BLUE.length)]).map((x) => x * 0.62), size: 0.28 + rnd() * 0.48 }));
  const lightGeo = lumpsOfStars(phone ? 16 : 24, 0.12, (i, rnd) => ({ col: i % 6 === 0 ? [1, 0.85, 0.65] : [0.62, 0.82, 1], size: 0.14 + rnd() * rnd() * 0.3 }));
  const layer = (g, m) => {
    const points = new THREE.Points(g, m);
    points.frustumCulled = false;
    const sc = new THREE.Scene();
    sc.add(points);
    return sc;
  };
  const puffMat = flow(NEB_FRAG, phone ? 260 : 420, 1), lightMat = flow(LIGHT_FRAG, phone ? 150 : 260, 1);
  const puffs = layer(puffGeo, puffMat), lights = layer(lightGeo, lightMat);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  renderer.autoClear = false;
  let fine = phone ? 0.85 : 1; // how many points of the volume for one of the screen's (CSS) points; lowered if the device is slow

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
  const row = el("div", "st-row"); // (the two quiet ones share a line)
  row.append(again, more);
  endBox.append(next, row);
  const title = createTitle(lang, { words: tx.words, styles: [3, 3, 3, 3] });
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
    look.pitch = Math.max(-1.35, Math.min(0.75, look.pitch + dp)); // (never over the pole)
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
    const dy = -(e.clientX - look.x) * 0.006, dp = (e.clientY - look.y) * 0.005;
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
  if (dev) window.__star = api;
  const draw = () => {
    T.value = t;
    // one slow, steady approach, round and a little above the disk
    const go = THREE.MathUtils.smoothstep(t, 0, 20);
    const tall = innerWidth < innerHeight;
    const far = (8.4 - 3.5 * go) * (tall ? 1 : 0.7) * (1 - 0.48 * THREE.MathUtils.smoothstep(t, IGNITE + 1.6, IGNITE + 4.8));
    const hit = t - IGNITE;
    const shake = hit > 0 ? Math.exp(-hit * 2.2) * 0.012 : 0;
    const tilt = 0.52 - 0.17 * go + Math.sin(t * 53) * shake + look.pitch;
    const round = 0.2 + t * 0.07 + look.yaw + (t > IGNITE ? Math.sin(t * 41) * Math.exp(-(t - IGNITE) * 2.2) * 0.012 : 0);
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
    // (the word just fades: its beginning and end are put far off, so that it is never made of sparks)
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (t - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - t) / 0.9)) : 0;
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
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
    if (look.id === null) {
      turn(look.vy * dt, look.vp * dt);
      const fade = Math.exp(-dt * 1.8);
      look.vy *= fade;
      look.vp *= fade;
    }
    // too slow for this device: a smaller volume
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 1 / 45 && fine > 0.45 && now - changed > 1200) {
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
  again.addEventListener("click", () => {
    // from the start, in place: the picture follows the clock, the sound is made anew
    t = 0;
    Object.assign(look, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    sound?.ac.close().catch(() => {});
    sound = makeSound();
    if (sound && muted) sound.master.gain.value = 0;
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
