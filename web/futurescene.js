// The scene of the station "Zukunft" (Entwurf B): what is still to come. Five pictures, one melting into the next: the Earth loses its seas,
// the Sun swells to a red giant, the Earth before it (whether it is swallowed is open), the Sun throws off its outer layers and a white dwarf
// stays, and the gas drifts off, to be part of new stars one day. An artist's picture. Times rounded (NASA: the Sun grows to a red giant in
// about 5 billion years and takes in Mercury and Venus, then leaves a white dwarf; the seas are gone in about a billion years).
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { CSS } from "./starscene.js";

const TEXT = {
  de: {
    words: [["HITZE"], ["ROTER RIESE"], ["ERDE?"], ["STILLE"], ["NEUANFANG"]],
    times: [
      "In etwa 1 Milliarde Jahren verdampfen die Ozeane",
      "In etwa 5 Milliarden Jahren verschluckt die Sonne Merkur und Venus",
      "Ob sie auch die Erde verschluckt, ist offen",
      "Die Sonne stößt ihre Hülle ab, ein Weißer Zwerg bleibt",
      "Das Gas zieht ins All und kann Teil neuer Sterne werden",
    ],
    note: "Eine Darstellung, kein Foto. Zeiten gerundet, Größen und Abstände nicht maßstabsgetreu (NASA).",
    skip: "Überspringen ›",
    next: "Zum Start ›",
    more: "Mehr erfahren",
    again: "Noch einmal",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["HEAT"], ["RED GIANT"], ["EARTH?"], ["SILENCE"], ["ANEW"]],
    times: [
      "In about 1 billion years the oceans boil away",
      "In about 5 billion years the Sun swallows Mercury and Venus",
      "Whether it swallows the Earth too is an open question",
      "The Sun sheds its outer layers, a white dwarf remains",
      "The gas drifts into space and may become part of new stars",
    ],
    note: "An artist's picture, not a photo. Times rounded, sizes and distances not to scale (NASA).",
    skip: "Skip ›",
    next: "To the start ›",
    more: "Learn more",
    again: "Play again",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const SHOTS = [0, 10, 20, 29, 38]; // when each picture begins
const END_AT = 46; // the buttons come
const WORD_AT = [[1.2, 8.8], [11, 18.6], [21, 27.6], [30.2, 36.6], [40, 45.4]];

const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect;
  uniform sampler2D uNoise, uDay, uCloud, uMercury;
  #define PI 3.14159265

  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
    return mix(v.g, v.r, f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; }
    return v;
  }
  float ridge(vec3 p) { return 1.0 - abs(noise(p) * 2.0 - 1.0); }

  // the far stars: two layers of small points
  vec3 sky(vec2 q) {
    vec3 col = vec3(0.0);
    for (int L = 0; L < 2; L++) {
      float f = float(L);
      vec2 g = q * (46.0 + 40.0 * f) + 17.0 * f;
      vec2 c = floor(g), d = fract(g) - 0.5;
      float r = texture2D(uNoise, (c + 0.5) / 256.0).b;
      vec2 off = texture2D(uNoise, (c + 40.5) / 256.0).rg - 0.5;
      float l = length(d - off * 0.7);
      col += mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.9, 0.75), off.x + 0.5) * step(0.93, r) * smoothstep(0.13, 0.0, l) * (r - 0.9) * 8.0;
    }
    return col;
  }

  vec3 turned(vec3 n, float a) { float c = cos(a), s = sin(a); return vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x); }
  vec2 mapOf(vec3 n) { return vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, asin(clamp(n.y, -1.0, 1.0)) / PI + 0.5); }

  // a star as a seething ball with its glow. red: 0 as the Sun today, 1 a red giant (cooler, with far greater cells)
  void star(inout vec3 col, vec2 q, vec2 c, float R, float red, float power) {
    vec2 d = q - c;
    float r = length(d) / R;
    vec3 hot = mix(vec3(1.0, 0.93, 0.66), vec3(1.0, 0.6, 0.2), red);
    vec3 mid = mix(vec3(1.0, 0.6, 0.1), vec3(0.85, 0.2, 0.03), red);
    vec3 deep = mix(vec3(0.75, 0.25, 0.01), vec3(0.3, 0.03, 0.005), red);
    if (r < 1.02) {
      vec3 n = turned(vec3(d / R, sqrt(max(1.0 - r * r, 0.0))), uT * mix(0.05, 0.018, red));
      float cells = mix(13.0, 3.4, red);
      vec3 warp = vec3(noise(n * cells * 0.7 + uT * 0.07), noise(n * cells * 0.7 + 9.0), noise(n * cells * 0.7 + 17.0 - uT * 0.05)) - 0.5;
      vec3 m = n * cells + warp * 1.5;
      float tone = ridge(m + uT * 0.12) * 0.45 + ridge(m * 2.3 - uT * 0.2) * 0.3 + noise(m * 6.0 + uT * 0.3) * 0.25;
      tone += (noise(n * cells * 0.35 + 30.0) - 0.5) * mix(0.3, 0.9, red); // (great dark and bright regions)
      // the fine grain on top, and dark seams between the cells
      vec3 fm = turned(n, 0.0) * mix(46.0, 34.0, red) + warp * 3.0;
      float grain = noise(fm + uT * 0.5) * 0.65 + noise(fm * 2.3 - uT * 0.8) * 0.35;
      tone += (grain - 0.5) * mix(0.28, 0.42, red);
      tone -= pow(ridge(m * 3.1 + warp * 2.0 + 5.0), 10.0) * 0.22 * red;
      vec3 s = mix(deep, mid, smoothstep(0.3, 0.6, tone));
      s = mix(s, hot, smoothstep(0.58, 0.92, tone));
      float facing = sqrt(max(1.0 - r * r, 0.0));
      s *= mix(0.45, 1.15, pow(facing, mix(0.45, 0.7, red)));
      col = mix(col, s * (1.1 + power * 0.3), smoothstep(1.0 + mix(0.004, 0.035, red), 1.0 - mix(0.004, 0.035, red), r + (noise(n * 22.0) - 0.5) * 0.03 * red));
    }
    float out_ = max(r - 0.985, 0.0);
    float a = atan(d.y, d.x);
    float tongue = noise(vec3(cos(a) * 7.0, sin(a) * 7.0, out_ * 5.0 - uT * 0.35)) * 0.65 + noise(vec3(cos(a) * 19.0, sin(a) * 19.0, out_ * 13.0 - uT * 0.7)) * 0.35;
    float edge = smoothstep(0.97, 1.0, r);
    col += mid * edge * (exp(-out_ / 0.045) * 0.65 + exp(-out_ / (0.1 + 0.28 * pow(tongue, 2.0))) * pow(tongue, 2.0) * 0.9) * power;
    col += mix(vec3(1.0, 0.6, 0.2), vec3(0.8, 0.18, 0.04), red) * exp(-out_ / 0.6) * 0.16 * power * edge;
  }

  // the Earth: dry 0 as today, 1 the seas gone; lava: the rock glowing in its cracks. L: where the light comes from
  void earth(inout vec3 col, vec2 q, vec2 c, float R, float dry, float lava, vec3 L, vec3 light) {
    vec2 d = q - c;
    float r = length(d) / R;
    vec3 air = mix(mix(vec3(0.3, 0.55, 1.0), vec3(1.0, 0.55, 0.2), smoothstep(0.1, 0.6, dry)), vec3(1.0, 0.3, 0.06), lava);
    if (r < 1.0) {
      float z = sqrt(1.0 - r * r);
      vec3 flat_ = vec3(d / R, z);
      vec3 n = turned(flat_, 0.35 + uT * 0.035);
      vec2 uv = mapOf(n);
      vec3 day = texture2D(uDay, uv).rgb;
      float sea = smoothstep(0.0, 0.08, day.b - max(day.r, day.g * 0.9));
      float deep = fbm(n * 3.4 + 4.0);                    // (where the water lies deepest it stays longest)
      float wet = sea * smoothstep(dry * 0.75 - 0.04, dry * 0.75 + 0.02, deep - 0.2) * (1.0 - step(0.995, dry));
      float lum = dot(day, vec3(0.3, 0.55, 0.15));
      float grain = fbm(n * 14.0);
      vec3 land = mix(day, vec3(1.25, 0.82, 0.48) * (lum + 0.08) * (0.7 + 0.6 * grain), smoothstep(0.0, 0.75, dry));
      vec3 floor_ = mix(vec3(0.24, 0.15, 0.09), vec3(0.5, 0.38, 0.26), smoothstep(0.35, 0.65, grain));
      floor_ = mix(floor_, vec3(0.86, 0.82, 0.72), smoothstep(0.55, 0.68, fbm(n * 7.0 + 11.0)) * (1.0 - smoothstep(0.7, 1.0, dry))); // (salt)
      vec3 s = mix(land, mix(floor_, day, wet), sea);
      s = mix(s, s * vec3(0.3, 0.2, 0.17), lava);
      float diff = smoothstep(-0.12, 0.75, dot(flat_, L));
      vec3 lit = s * light * diff * 1.15;
      vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
      lit += light * pow(max(dot(flat_, H), 0.0), 60.0) * wet * 0.5;
      float cloud = texture2D(uCloud, uv + vec2(uT * 0.004, 0.0)).r;
      float steam = smoothstep(0.05, 0.4, dry) * (1.0 - smoothstep(0.45, 0.85, dry));
      cloud = clamp(cloud * (1.0 - smoothstep(0.55, 0.9, dry)) + steam * smoothstep(0.35, 0.75, fbm(n * 4.0 + uT * 0.08)), 0.0, 1.0);
      lit = mix(lit, light * diff * 0.95, cloud * 0.9);
      if (lava > 0.0) {
        float crack = pow(ridge(n * 7.0 + fbm(n * 5.0) * 2.0), 14.0) + pow(ridge(n * 17.0 + 7.0), 20.0) * 0.6;
        float pool = smoothstep(0.62, 0.78, fbm(n * 3.0 + 21.0 + uT * 0.04));
        lit += vec3(1.5, 0.42, 0.04) * (crack * (0.6 + 0.4 * sin(uT * 2.0 + grain * 30.0)) + pool * (0.35 + noise(n * 26.0 + uT * 0.5) * 0.7)) * lava;
      }
      lit += air * pow(1.0 - z, 2.5) * (0.25 + diff) * 0.9;
      col = mix(col, lit, smoothstep(1.0, 1.0 - 0.006 / max(R, 0.02), r));
    }
    float out_ = max(r - 1.0, 0.0);
    col += air * exp(-out_ / 0.055) * step(1.0, r) * 0.5 * smoothstep(-0.6, 0.5, dot(vec3(d / (length(d) + 1e-5), 0.0), L));
  }

  // a small rocky planet near the Sun
  void rocky(inout vec3 col, vec2 q, vec2 c, float R, int which, vec3 L, float alpha) {
    vec2 d = q - c;
    float r = length(d) / R;
    if (r >= 1.0 || alpha <= 0.0) return;
    float z = sqrt(1.0 - r * r);
    vec3 flat_ = vec3(d / R, z);
    vec3 n = turned(flat_, uT * 0.08);
    vec3 s;
    if (which == 0) s = texture2D(uMercury, mapOf(n)).rgb;
    else s = mix(vec3(0.72, 0.52, 0.28), vec3(0.98, 0.86, 0.6), fbm(vec3(n.x * 2.0, n.y * 7.0 + fbm(n * 3.0) * 2.2, n.z * 2.0)));
    vec3 lit = s * (smoothstep(-0.15, 0.8, dot(flat_, L)) * 1.1 + 0.03) * vec3(1.0, 0.82, 0.68);
    col = mix(col, lit, smoothstep(1.0, 0.94, r) * alpha);
  }

  // where Mercury, Venus and the Earth stand, along the line away from the Sun
  vec3 heat(vec2 q, float s) {
    vec3 col = sky(q) * 0.8;
    float tall = step(uAspect, 1.0);
    float R = min(0.27, uAspect * 0.37) * (1.0 + 0.012 * s);
    vec2 sun = vec2(uAspect * 0.5 - mix(0.2, 0.07, tall), mix(0.33, 0.36, tall));
    float dry = smoothstep(1.2, 8.8, s);
    star(col, q, sun, mix(0.065, 0.1, dry), 0.0, 1.0 + dry);
    col += vec3(1.0, 0.55, 0.2) * exp(-length(q - sun) * 3.2) * 0.3 * dry;
    vec3 light = mix(vec3(1.0, 0.98, 0.95), vec3(1.28, 1.05, 0.82), dry);
    earth(col, q, vec2(0.0, mix(0.02, 0.06, tall)), R, dry, 0.0, normalize(vec3(0.62, 0.45, 0.6)), light);
    return col;
  }

  vec3 giant(vec2 q, float s) {
    vec3 col = sky(q);
    float tall = step(uAspect, 1.0);
    vec2 from = mix(vec2(-uAspect * 0.34, 0.04), vec2(-0.02, -0.17), tall);
    vec2 way = mix(vec2(1.0, 0.02), normalize(vec2(0.07, 1.0)), tall);
    float len = mix(uAspect * 0.72, 0.56, tall);
    float grow = smoothstep(0.8, 8.6, s);
    float R = len * mix(0.13, 0.72, grow * grow * 0.4 + grow * 0.6);
    vec2 me = from + way * len * 0.36, ve = from + way * len * 0.56, ea = from + way * len * 0.94;
    float red = smoothstep(0.5, 6.0, s);
    vec3 L = vec3(-way * 0.92, 0.38);
    float small_ = min(0.022, uAspect * 0.04);
    rocky(col, q, me, small_ * 0.75, 0, L, 1.0 - smoothstep(len * 0.33, len * 0.38, R));
    rocky(col, q, ve, small_ * 1.25, 1, L, 1.0 - smoothstep(len * 0.53, len * 0.59, R));
    earth(col, q, ea, small_ * 1.5, smoothstep(0.0, 1.0, s * 0.2 + 0.6), 0.0, L, vec3(1.2, 0.85, 0.65));
    star(col, q, from, R, red, 1.0 + 0.4 * red);
    // each flares as the Sun reaches it
    for (int i = 0; i < 2; i++) {
      vec2 p = i == 0 ? me : ve;
      float at = length(p - from);
      float since = (R - at + small_) / (len * 0.09);
      if (since > 0.0 && since < 3.0) {
        vec2 d = q - p;
        float flare = exp(-since * 1.6) * smoothstep(0.0, 0.25, since);
        col += vec3(1.3, 0.85, 0.45) * flare * (exp(-dot(d, d) / (small_ * small_ * 3.0)) * 1.6 + exp(-length(d) / (small_ * 3.0)) * 0.5);
        col += vec3(1.0, 0.55, 0.2) * flare * exp(-pow((length(d) - small_ * (1.0 + since * 2.5)) / (small_ * 0.35), 2.0)) * 0.7;
      }
    }
    return col;
  }

  vec3 before(vec2 q, float s) {
    vec3 col = sky(q) * 0.7;
    float tall = step(uAspect, 1.0);
    vec2 sun = mix(vec2(-uAspect * 0.5 - 0.35, -0.42), vec2(-0.3, -0.98), tall);
    float R = mix(1.0, 0.95, tall) * (1.0 + 0.008 * s);
    star(col, q, sun, R, 1.0, 1.25);
    vec2 at = mix(vec2(uAspect * 0.14, 0.05), vec2(0.03, 0.16), tall) + vec2(0.0, 0.004) * s;
    float er = min(0.15, uAspect * 0.23) * (1.0 + 0.012 * s);
    vec2 away = normalize(at - sun);
    // what boils off the Earth is driven away from the Sun
    vec2 d = q - at;
    float along = dot(d, away) / er, side = dot(d, vec2(-away.y, away.x)) / er;
    if (along > -0.3 && along < 6.0) {
      float wide = 0.75 + max(along, 0.0) * 0.28;
      float thread = fbm(vec3(side * 3.2 / wide, along * 1.1 - uT * 0.9, 4.0));
      col += vec3(1.0, 0.36, 0.08) * exp(-pow(side / wide, 2.0) * 2.0) * smoothstep(0.42, 0.8, thread) * smoothstep(-0.3, 0.9, along) * exp(-max(along, 0.0) * 0.55) * 1.3;
    }
    earth(col, q, at, er, 1.0, 1.0, normalize(vec3(-away * 0.95, 0.28)), vec3(1.5, 0.6, 0.28));
    col += vec3(0.35, 0.07, 0.01) * exp(-length(q - sun) * 0.9) * 0.6;
    return col;
  }

  // the shed layers: shells of glowing gas round a tiny white star
  vec3 shells(vec2 q, float s) {
    vec3 col = sky(q);
    vec2 c = vec2(0.0, 0.07);
    vec2 d = q - c;
    float size = min(0.36, uAspect * 0.52);
    float grow = 0.42 + 0.6 * (1.0 - exp(-s * 0.3)) + s * 0.012;
    vec2 p = vec2(d.x, d.y * 1.14) / (size * grow);
    float a = atan(p.y, p.x), r = length(p);
    vec3 flow = vec3(p * 2.2, uT * 0.05);
    vec2 bend = vec2(fbm(flow + 3.0), fbm(flow + 13.0)) - 0.5;
    float rr = length(p + bend * 0.5);
    float fil = pow(ridge(vec3(vec2(cos(a), sin(a)) * 9.0 + bend * 6.0, rr * 2.2 - uT * 0.1)), 3.0);
    float clumps = fbm(vec3((p + bend) * 5.5, uT * 0.07));
    float ring = exp(-pow((rr - 0.72) / 0.17, 2.0));
    float inner = exp(-pow(rr / 0.62, 4.0));
    float outer = exp(-pow((rr - 1.08) / 0.26, 2.0));
    col += vec3(0.04, 0.42, 0.62) * inner * (0.2 + 0.9 * clumps * clumps) * 0.85;
    col += vec3(0.25, 0.8, 0.6) * ring * smoothstep(0.62, 0.3, abs(rr - 0.62) + 0.2) * fil * 0.5;
    col += vec3(1.0, 0.66, 0.24) * ring * (0.25 + 1.3 * fil) * smoothstep(0.28, 0.72, clumps) * 1.05;
    col += vec3(0.85, 0.12, 0.16) * outer * (0.15 + 1.2 * fil) * smoothstep(0.3, 0.7, clumps) * 0.85;
    col += vec3(0.25, 0.1, 0.45) * exp(-pow((r - 1.35) / 0.4, 2.0)) * smoothstep(0.35, 0.75, fbm(vec3(p * 2.0 + bend, 7.0))) * 0.45;
    // the white dwarf: small as the Earth, very hot
    float l = length(d);
    col += vec3(0.95, 0.98, 1.0) * smoothstep(0.0085, 0.0055, l) * 1.6;
    col += vec3(0.6, 0.78, 1.0) * (exp(-l / 0.014) * 0.8 + exp(-l / 0.07) * 0.18);
    // at first the light of the last breath, white, then it clears
    col += vec3(1.0, 0.8, 0.55) * exp(-s * 2.2) * exp(-l / (0.08 + s * 0.3));
    return col;
  }

  // the gas far out: it thins, drifts, and one day gathers again
  vec3 anew(vec2 q, float s) {
    vec3 col = sky(q) * (1.0 + 0.3 * smoothstep(1.0, 6.0, s));
    vec2 c = vec2(0.0, 0.08);
    vec2 d = q - c;
    float size = min(0.42, uAspect * 0.62);
    float gather = smoothstep(0.5, 8.0, s);
    vec2 p = d / (size * mix(1.55, 0.9, gather));
    vec3 flow = vec3(p * 1.7, uT * 0.045);
    vec2 bend = vec2(fbm(flow + 5.0), fbm(flow + 19.0)) - 0.5;
    float n = fbm(vec3((p + bend * 1.3) * 2.6, uT * 0.06));
    float thin = fbm(vec3((p - bend) * 6.0, uT * 0.09 + 4.0));
    float body = exp(-pow(length(p + bend * 0.7), 2.0) * 1.5);
    float cloud = smoothstep(0.28, 0.78, n) * body;
    vec3 tint = mix(vec3(0.03, 0.2, 0.62), vec3(0.05, 0.5, 0.85), smoothstep(0.4, 0.65, thin));
    tint = mix(tint, vec3(0.38, 0.08, 0.58), smoothstep(0.52, 0.72, fbm(vec3(p * 2.2 + 8.0, 1.0))));
    tint = mix(mix(vec3(0.7, 0.2, 0.2), vec3(0.8, 0.5, 0.2), thin), tint, smoothstep(0.0, 4.0, s)); // (from the warm shells to a cold cloud)
    col += tint * cloud * (1.3 + thin) * 1.25;
    col += vec3(0.5, 0.75, 1.0) * pow(cloud, 2.0) * thin * 0.7;
    col *= 1.0 - 0.35 * body * smoothstep(0.55, 0.75, fbm(vec3((p + bend) * 3.6, 9.0))); // (dark dust)
    // young lights kindle deep inside
    for (int i = 0; i < 7; i++) {
      float k = float(i);
      vec2 at = c + vec2(sin(k * 2.4 + 1.0), cos(k * 3.7)) * size * (0.1 + 0.07 * k) * vec2(0.8, 0.6);
      float born = smoothstep(2.6 + k * 0.75, 3.8 + k * 0.75, s);
      float l = length(q - at);
      col += mix(vec3(0.6, 0.8, 1.0), vec3(1.0, 0.85, 0.65), step(4.5, k)) * born * (exp(-l / 0.0035) * 1.5 + exp(-l / 0.026) * 0.3 * (0.8 + 0.2 * sin(uT * 1.7 + k)));
    }
    return col;
  }

  float part(float from, float to) { return smoothstep(from - 0.7, from + 0.7, uT) * (1.0 - smoothstep(to - 0.7, to + 0.7, uT)); }

  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec3 col = vec3(0.0);
    float a = 1.0 - smoothstep(9.3, 10.7, uT), b = part(10.0, 20.0), c = part(20.0, 29.0), d = part(29.0, 38.0), e = smoothstep(37.3, 38.7, uT);
    if (a > 0.0) col += heat(q, uT) * a;
    if (b > 0.0) col += giant(q, uT - 10.0) * b;
    if (c > 0.0) col += before(q, uT - 20.0) * c;
    if (d > 0.0) col += shells(q, uT - 29.0) * d;
    if (e > 0.0) col += anew(q, uT - 38.0) * e;
    // bright places keep their colour instead of burning out
    float m = max(max(col.r, col.g), col.b);
    float over = max(m - 0.75, 0.0);
    col *= (min(m, 0.75) + over / (1.0 + over * 2.2)) / max(m, 1e-4);
    col *= mix(0.5, 1.0, smoothstep(0.05, 0.3, vUv.y)); // (darker behind the text)
    col *= smoothstep(0.0, 1.2, uT);
    col += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

function noiseTexture() {
  let seed = 11;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  // (green is red moved by (37, 17): the step from one slice of the noise to the next)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const t = new THREE.DataTexture(data, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// sound, made here: a deep bed all the way, a hiss of heat, the swelling of the giant with a blow for each planet taken, a quiet chord
// for the shells, and a few bright notes at the new beginning
function makeSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(ac.destination);
  const t0 = ac.currentTime;
  const swell = (points) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    for (const [at, level] of points) g.gain.linearRampToValueAtTime(level, t0 + at);
    g.connect(master);
    return g;
  };
  const osc = (freq, into, from, to, type = "sine", end = freq) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0 + from);
    o.frequency.exponentialRampToValueAtTime(end, t0 + to);
    o.connect(into);
    o.start(t0 + from);
    o.stop(t0 + to + 0.05);
  };
  const buffer = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const noise = (type, freq, into, from, to) => {
    const s = ac.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    s.connect(f).connect(into);
    s.start(t0 + from);
    s.stop(t0 + to + 0.05);
  };
  osc(49, swell([[3, 0.16], [20, 0.2], [29, 0.08], [44, 0.08], [56, 0]]), 0, 56);
  osc(98, swell([[4, 0.05], [27, 0.05], [30, 0]]), 0, 30, "triangle", 82);
  noise("highpass", 900, swell([[1, 0], [8, 0.07], [10, 0.02], [12, 0]]), 0.5, 12);
  noise("lowpass", 220, swell([[9.5, 0], [17, 0.9], [20, 0.55], [27, 0.6], [30, 0]]), 9.5, 30);
  osc(36, swell([[10, 0], [18, 0.22], [28, 0.16], [30, 0]]), 10, 30, "sine", 52);
  for (const at of [14.6, 16.9]) {
    const g = swell([[at, 0], [at + 0.03, 0.55]]);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + at + 2);
    osc(80, g, at, at + 2.1, "sine", 28);
  }
  noise("lowpass", 1400, swell([[28.6, 0], [29.4, 0.5], [32, 0.08], [35, 0]]), 28.6, 35);
  for (const [i, f] of [220, 277.2, 329.6, 440].entries()) osc(f, swell([[29.5 + i * 0.4, 0], [33 + i * 0.3, 0.045], [37, 0.03], [40, 0]]), 29.5, 40);
  for (const [i, f] of [196, 293.7, 392, 493.9].entries()) osc(f, swell([[38 + i * 0.3, 0], [42, 0.05], [48, 0.035], [56, 0]]), 38, 56, "triangle");
  for (const [i, f] of [784, 988, 1175, 1319, 1568, 1976, 2349].entries()) {
    const at = 40.6 + i * 0.75;
    const g = swell([[at, 0], [at + 0.02, 0.035], [at + 0.7, 0.009], [at + 1.8, 0]]);
    osc(f, g, at, at + 1.8);
  }
  return { ac, master };
}

let playing = false;
// onNext: the visitor goes on; onMore: to the lesson; a skip closes the scene and nothing else happens
export function playFutureScene({ lang, onNext, onMore }) {
  if (playing) return;
  playing = true;
  const tx = TEXT[lang] ?? TEXT.en;
  const canvas = el("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  } catch {
    playing = false;
    return onMore?.(); // no WebGL: the lesson instead
  }
  const style = el("style");
  style.textContent = CSS;
  const root = el("div", "st-scene");
  const phone = Math.min(innerWidth, innerHeight) < 700;
  let fine = Math.min(phone ? 1.4 : 1.5, devicePixelRatio || 1); // (lowered if the device is slow)

  const noiseTex = noiseTexture();
  const loader = new THREE.TextureLoader();
  const waiting = [];
  const picture = (url) => {
    let done;
    waiting.push(new Promise((r) => (done = r)));
    const t = loader.load(url, () => done(), undefined, () => done());
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  const uniforms = { uT: { value: 0 }, uAspect: { value: 1 }, uNoise: { value: noiseTex }, uDay: { value: picture("textures/earth_day.jpg") }, uCloud: { value: picture("textures/earth_clouds.jpg") }, uMercury: { value: picture("textures/mercury.jpg") } };
  const material = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, uniforms, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, material);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();

  const button = (cls, text) => {
    const b = el("button", cls, text);
    b.type = "button";
    return b;
  };
  const soundBtn = button("st-top", tx.sound);
  soundBtn.style.left = "12px";
  const skip = button("st-top", tx.skip);
  skip.style.right = "12px";
  const timeEl = el("div", "bb-time", tx.times[0]);
  const note = el("div", "st-note", tx.note);
  const endBox = el("div", "st-end");
  const next = button("st-next", tx.next);
  const more = button("st-more", tx.more);
  const again = button("st-again", "↻");
  again.title = tx.again;
  again.setAttribute("aria-label", tx.again);
  const row = el("div", "st-row");
  row.append(again, more);
  endBox.append(next, row);
  const title = createTitle(lang, { words: tx.words, styles: [3, 3, 3, 3, 3] });
  root.append(canvas, title.canvas, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    renderer.setPixelRatio(fine);
    renderer.setSize(innerWidth, innerHeight, false);
    uniforms.uAspect.value = innerWidth / innerHeight;
    title.resize();
  };
  resize();
  addEventListener("resize", resize);

  let sound = null; // (made when the pictures are there, so that both begin together)
  let muted = false;
  soundBtn.addEventListener("click", () => {
    muted = !muted;
    if (sound) sound.master.gain.value = muted ? 0 : 0.8;
    soundBtn.textContent = muted ? tx.soundOn : tx.sound;
  });
  const startSound = () => {
    sound?.ac.close().catch(() => {});
    sound = makeSound();
    sound?.ac.resume?.().catch(() => {});
    if (sound && muted) sound.master.gain.value = 0;
  };
  startSound(); // (the scene is opened by a tap, so the sound may start)

  let t = 0, last = performance.now(), raf = 0, ended = false;
  let slow = 1 / 60, changed = performance.now() + 2000;
  const api = { hold: false, seek: (x) => (t = x) };
  if (new URLSearchParams(location.search).has("dev")) window.__future = api;
  const draw = () => {
    uniforms.uT.value = t;
    renderer.render(paint, flat);
    const k = WORD_AT.findIndex(([a, b]) => t >= a && t < b);
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (t - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - t) / 0.9)) : 0;
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
    let shot = 0;
    while (shot < SHOTS.length - 1 && t >= SHOTS[shot + 1]) shot++;
    if (timeEl.textContent !== tx.times[shot]) timeEl.textContent = tx.times[shot];
    endBox.classList.toggle("st-on", t >= END_AT);
    skip.style.display = t >= END_AT ? "none" : "";
  };
  const frame = (now) => {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!api.hold) t += dt;
    // too slow for this device: fewer points
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 1 / 40 && fine > 0.7 && now - changed > 1200) {
      fine *= 0.84;
      changed = now;
      resize();
    }
    draw();
  };
  const ready = () => {
    if (ended) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  Promise.all([renderer.compileAsync(paint, flat), ...waiting]).then(ready, ready);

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
      for (const x of [geo, material, noiseTex, uniforms.uDay.value, uniforms.uCloud.value, uniforms.uMercury.value]) x.dispose();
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
    t = 0;
    startSound();
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
