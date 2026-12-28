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
      "Viel später kann dieses Gas, mit anderem vermischt, Teil neuer Sterne werden",
    ],
    note: "Eine Darstellung, kein Foto. Zeiten gerundet, Größen und Abstände nicht maßstabsgetreu (NASA).",
    skip: "Überspringen ›",
    next: "Zum Start ›",
    more: "Mehr erfahren",
    again: "Noch einmal",
    sound: "Ton aus",
    soundOn: "Ton an",
    turn: "Ziehen zum Drehen",
  },
  en: {
    words: [["HEAT"], ["RED GIANT"], ["EARTH?"], ["SILENCE"], ["ANEW"]],
    times: [
      "In about 1 billion years the oceans boil away",
      "In about 5 billion years the Sun swallows Mercury and Venus",
      "Whether it swallows the Earth too is an open question",
      "The Sun sheds its outer layers, a white dwarf remains",
      "Much later this gas, mixed with other gas, may become part of new stars",
    ],
    note: "An artist's picture, not a photo. Times rounded, sizes and distances not to scale (NASA).",
    skip: "Skip ›",
    next: "To the start ›",
    more: "Learn more",
    again: "Play again",
    sound: "Sound off",
    soundOn: "Sound on",
    turn: "Drag to turn",
  },
};
const SHOTS = [0, 10, 20, 29, 38]; // when each picture begins
const END_AT = 46; // the buttons come
// The times above and in the pictures are the pictures' own. The seconds that pass run a little differently; each pair is
// [seconds that pass, the pictures' time], with a steady pace between them.
const CLOCK = [[0, 0], [9.5, 6.8], [12, 9.6], [13, 11.2], [22, 20], [28, 29], [30, 31], [35, 38], [43, 46]];
const bend = (x, from, to) => {
  let i = 1;
  while (i < CLOCK.length - 1 && x > CLOCK[i][from]) i++;
  const a = CLOCK[i - 1], b = CLOCK[i];
  return a[to] + ((x - a[from]) * (b[to] - a[to])) / (b[from] - a[from]);
};
const toScene = (x) => bend(x, 0, 1);
const toReal = (x) => bend(x, 1, 0);
const WORD_AT = [[1.2, 8.8], [11, 18.6], [21, 27.6], [32.8, 37], [40, 45.4]];

// the gas of the two last pictures is a real volume, so it can be looked at from all sides: the shed layers (a shell), which then turn
// into the new cloud. It is drawn small (it is soft anyway) and laid under the sharp stars. Out: the light, and how much shines through.
const GAS = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect, uYaw, uPitch;
  uniform sampler2D uNoise;

  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = textureLod(uNoise, (uv + 0.5) / 256.0, 0.0).rg;
    return mix(v.g, v.r, f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.13 + 3.1; a *= 0.5; }
    return v;
  }
  vec3 spin(vec3 v) {
    float c = cos(uPitch), s = sin(uPitch);
    v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
    c = cos(uYaw); s = sin(uYaw);
    return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
  }

  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    float morph = smoothstep(36.4, 41.0, uT);
    float born = smoothstep(29.75, 30.3, uT);
    float size = mix(min(0.36, uAspect * 0.52), min(0.34, uAspect * 0.56), morph);
    vec2 sc = (q - vec2(0.0, 0.075)) / size;
    vec3 ro = spin(vec3(0.0, 0.0, -3.0)), rd = spin(normalize(vec3(sc, 3.0)));
    float b = dot(ro, rd), h = b * b - (dot(ro, ro) - 6.0);
    if (h <= 0.0 || born <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    h = sqrt(h);
    float dt = 2.0 * h / float(STEPS);
    float at = -b - h + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); // (an even scatter, no grain)

    float out_ = max(uT - 29.85, 0.0);                       // (since the burst)
    float Rs = (mix(0.2, 0.86, 1.0 - exp(-out_ * 0.85)) + out_ * 0.014) * (1.0 + morph * 1.25);
    float gather = smoothstep(0.5, 8.0, uT - 38.0);
    float grown = mix(1.35, 1.0, gather);
    float since = uT - 44.2;                                  // (since the new star lit)
    float blown = since > 0.0 ? 1.0 - exp(-since * 0.8) : 0.0;
    float on = since > 0.0 ? smoothstep(0.0, 0.3, since) : 0.0;

    vec3 col = vec3(0.0);
    float through = 1.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 x = ro + rd * (at + float(i) * dt);
      float r = length(x);
      vec3 emis = vec3(0.0);
      float dens = 0.0, dust = 0.0;

      if (morph < 1.0 && r < 2.42) {
        vec3 u = x * vec3(1.0, 1.18, 1.0) / Rs;
        float ru = length(u);
        if (ru < 1.9) {
          vec3 w = vec3(noise(u * 2.1), noise(u * 2.1 + 11.0), noise(u * 2.1 + 23.0)) - 0.5;
          float calm = smoothstep(0.8, 3.2, out_);
          float r1 = length(u + w * mix(0.62, 0.28, calm));
          float n = fbm(u * 3.4 + w * 1.6 + vec3(0.0, 0.0, uT * 0.04));
          float fil = 1.0 - abs(noise(u * 8.0 + w * 5.0) * 2.0 - 1.0);
          fil *= fil; fil *= fil;
          float e = (r1 - 1.0) / mix(0.15, 0.12, calm);
          float ring = exp(-e * e) * smoothstep(0.36, 0.68, n);
          float e2 = r1 / 0.7;
          float inner = exp(-e2 * e2 * e2 * e2) * n * n;
          float e3 = (r1 - 1.36) / 0.2;
          float outer = exp(-e3 * e3) * smoothstep(0.42, 0.7, n);
          // the shell was thrown off mostly round the waist: seen from the front a ring with a dark middle, as in the Ring Nebula
          float axis = dot(u / (ru + 1e-4), vec3(0.2, 0.3, 0.933)) / 0.5;
          float waist = mix(1.0, 0.04 + 1.7 * exp(-axis * axis), calm);
          ring *= waist;
          inner *= 1.0 - 0.88 * calm;
          outer *= (1.0 - 0.5 * calm) * waist;
          vec3 em = mix(vec3(1.0, 0.5, 0.12), vec3(1.0, 0.86, 0.45), fil) * ring * (0.5 + 3.2 * fil);
          em += vec3(0.25, 0.85, 0.65) * ring * smoothstep(1.02, 0.86, r1) * (0.3 + 1.4 * fil);
          em += vec3(0.04, 0.4, 0.75) * inner * 1.1 * (1.0 - smoothstep(0.0, 0.4, morph));
          inner *= 1.0 - smoothstep(0.0, 0.4, morph);
          em += mix(vec3(0.75, 0.06, 0.1), vec3(1.0, 0.25, 0.2), fil) * outer * (0.5 + 2.4 * fil);
          em *= mix(0.55, 1.0, exp(-out_ * 0.6)) * (1.0 + 1.4 * exp(-out_ * 1.3));  // (hot at first)
          float fade = born * (1.0 - smoothstep(0.25, 1.0, morph)) * (1.0 - smoothstep(1.85, 2.42, r));
          emis += em * 1.35 * fade;
          dens += (ring + outer * 0.6 + inner * 0.12) * 1.9 * fade;
        }
      }

      if (morph > 0.0) {
        vec3 y = x / grown;
        float ry = length(y);
        y -= y / (ry + 1e-4) * blown * 0.34 * exp(-ry * ry * 1.6);
        vec3 ey = y * vec3(0.85, 1.2, 1.0);
        float env = exp(-dot(ey, ey) * 1.25);
        if (env > 0.03) {
          vec3 w = vec3(noise(y * 1.7 + 4.0), noise(y * 1.7 + 15.0), noise(y * 1.7 + 27.0)) - 0.5;
          vec3 z = y * 2.2 + w * 2.6 + vec3(0.0, 0.0, uT * 0.025);
          float n = fbm(z);
          float hole = (1.0 - smoothstep(36.6, 40.6, uT)) * 2.1;       // (the drifting gas gathers again, from outside in)
          float cl = smoothstep(0.46, 0.72, n) * (env - 0.03) * smoothstep(hole - 0.5, hole, ry) * smoothstep(36.4, 38.6, uT);
          if (cl > 0.003) {
            // the side that faces the middle catches the light
            float n2 = fbm(z - y / (ry + 1e-4) * 0.32);
            float lit = clamp((n - n2) * 4.5 + 0.35, 0.0, 1.0);
            vec3 tint = mix(vec3(0.012, 0.05, 0.3), vec3(0.02, 0.36, 1.0), smoothstep(0.05, 0.55, lit));
            tint = mix(tint, vec3(0.45, 0.92, 1.0), smoothstep(0.55, 0.95, lit));
            tint = mix(tint, vec3(0.62, 0.1, 0.72) * (0.5 + lit), smoothstep(0.53, 0.7, noise(y * 2.1 + 9.0)) * 0.85);
            float star = on * (0.3 / (0.1 + r * r)) * (0.7 + 0.5 * exp(-since * 0.6));
            float hollow = 1.0 - blown * exp(-r * r * 16.0);
          tint = mix(vec3(0.55, 0.2, 0.42), tint, smoothstep(37.0, 39.8, uT));   // (cooling from the ring's glow)
            emis += (tint * (1.0 + star) + vec3(0.6, 0.8, 1.0) * star * lit * 0.6) * cl * hollow * 6.0;
            dens += cl * hollow * 3.6;
          }
          float d = smoothstep(0.55, 0.74, fbm(y * 3.1 + w * 1.4 + 31.0)) * env;
          dust += d * 7.0 * morph * (1.0 - blown * exp(-r * r * 10.0));
        }
      }

      col += through * emis * dt;
      through *= exp(-(dens * 0.9 + dust) * dt);
      if (through < 0.03) break;
    }
    gl_FragColor = vec4(col, through);
  }`;

const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect, uW, uSpin, uYaw, uPitch;
  uniform sampler2D uNoise, uDay, uCloud, uMercury, uGas;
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
      // a giant: a few huge soft cells of gas welling up, not cracks and seams
      if (red > 0.0) {
        vec3 g = n * 2.3 + warp * 1.2;
        vec3 roll = vec3(fbm(g + uT * 0.05), fbm(g + 11.0 - uT * 0.04), fbm(g + 23.0)) - 0.5;
        float soft = fbm(g * 1.3 + roll * 2.6 + uT * 0.06);
        soft = 0.5 + (soft - 0.48) * 2.1 + (noise(n * 30.0 + roll * 5.0 + uT * 0.4) - 0.5) * 0.16 + (noise(n * 68.0 - uT * 0.6) - 0.5) * 0.09;
        tone = mix(tone, soft, red);
      }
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

  float seaAt(vec2 uv) { vec3 t = texture2D(uDay, uv).rgb; return smoothstep(0.0, 0.08, t.b - max(t.r, t.g * 0.9)); }

  // the Earth: dry 0 as today, 1 the seas gone; lava: the rock glowing. L: where the light comes from
  void earth(inout vec3 col, vec2 q, vec2 c, float R, float dry, float lava, vec3 L, vec3 light) {
    vec2 d = q - c;
    float r = length(d) / R;
    float steam = smoothstep(0.04, 0.38, dry) * (1.0 - smoothstep(0.55, 0.92, dry));
    vec3 air = mix(mix(vec3(0.3, 0.55, 1.0), vec3(0.9, 0.88, 0.85), steam), vec3(1.0, 0.55, 0.22), smoothstep(0.6, 1.0, dry));
    air = mix(air, vec3(1.0, 0.33, 0.08), lava);
    if (r < 1.0) {
      float z = sqrt(1.0 - r * r);
      vec3 flat_ = vec3(d / R, z);
      float turn = 0.35 + uT * 0.035 + uSpin - lava * 0.8;
      vec3 n = turned(flat_, turn);
      vec3 Ln = turned(L, turn);
      vec2 uv = mapOf(n);
      vec3 day = texture2D(uDay, uv).rgb;
      float sea = smoothstep(0.0, 0.08, day.b - max(day.r, day.g * 0.9));
      float deep = fbm(n * 3.4 + 4.0);                    // (where the water lies deepest it stays longest)
      float wet = sea * smoothstep(dry * 0.75 - 0.04, dry * 0.75 + 0.02, deep - 0.2) * (1.0 - step(0.995, dry));
      float lum = dot(day, vec3(0.3, 0.55, 0.15));
      // mountains and sea floor stand up in the low light
      float high = fbm(n * 13.0) + 0.5 * fbm(n * 37.0);
      float toward = fbm((n + Ln * 0.012) * 13.0) + 0.5 * fbm((n + Ln * 0.012) * 37.0);
      float relief = clamp(1.0 + (high - toward) * 5.0 * (1.0 - wet) * (0.25 + 0.75 * max(1.0 - sea, smoothstep(0.1, 0.5, dry))), 0.35, 1.7);
      float grain = fbm(n * 26.0);
      vec3 land = mix(day * 1.05, (day * 0.55 + vec3(1.05, 0.62, 0.34) * (lum * 0.9 + 0.07)) * (0.8 + 0.4 * grain), smoothstep(0.05, 0.8, dry));
      vec3 floor_ = mix(vec3(0.11, 0.085, 0.08), vec3(0.36, 0.29, 0.24), smoothstep(0.3, 0.75, high));
      floor_ = mix(floor_, vec3(0.9, 0.86, 0.76), smoothstep(0.6, 0.74, fbm(n * 6.0 + 11.0)) * smoothstep(0.3, 0.6, dry) * (1.0 - smoothstep(0.8, 1.0, dry))); // (salt)
      vec3 s = mix(land, mix(floor_, day, wet), sea) * relief;
      // the old shores, a pale crust of salt: the map of the Earth stays to be read
      float coast = max(abs(seaAt(uv + vec2(0.0028, 0.0)) - sea), abs(seaAt(uv + vec2(0.0, 0.0056)) - sea));
      s = mix(s, vec3(0.93, 0.86, 0.72), coast * smoothstep(0.25, 0.7, dry) * 0.75);
      // burnt: the continents charred but with their own markings, the old sea floors black and broken, the shores aglow
      float hot = 0.0;
      if (lava > 0.0) {
        vec3 w = vec3(fbm(n * 4.0), fbm(n * 4.0 + 7.0), fbm(n * 4.0 + 13.0)) - 0.5;
        vec3 charred = vec3(0.78, 0.5, 0.33) * (pow(lum, 0.8) * 1.5 + 0.07) * (0.75 + 0.5 * grain) * relief;
        vec3 basalt = vec3(0.075, 0.045, 0.04) * (0.6 + 0.8 * high) * relief;
        s = mix(s, mix(charred, basalt, sea), smoothstep(0.0, 0.6, lava));
        float crack = pow(ridge(n * 7.0 + w * 3.0), 22.0) + pow(ridge(n * 17.0 + w * 4.0 + 7.0), 26.0) * 0.6;
        float lake = smoothstep(0.55, 0.7, fbm(n * 4.5 + w * 2.5 + 21.0 + uT * 0.03));
        float flicker = 0.75 + 0.25 * sin(uT * 2.0 + grain * 30.0);
        hot = (sea * (crack * 1.2 + lake * (0.3 + noise(n * 40.0 + uT * 0.6) * 0.6)) + (1.0 - sea) * crack * 0.25 + coast * 1.1) * flicker * lava;
      }
      float diff = smoothstep(-0.1, 0.8, dot(flat_, L));
      vec3 lit = s * light * diff * 1.15;
      vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
      lit += light * (pow(max(dot(flat_, H), 0.0), 60.0) * 0.55 + pow(max(dot(flat_, H), 0.0), 12.0) * 0.08) * wet;
      // clouds of today, then a thick swirling blanket of steam, which tears open and is gone
      vec3 sw = vec3(fbm(n * 3.0 + uT * 0.05), fbm(n * 3.0 + 9.0), fbm(n * 3.0 + 17.0 - uT * 0.05)) - 0.5;
      float cloud = texture2D(uCloud, uv + vec2(uT * 0.004, 0.0)).r * (1.0 - smoothstep(0.45, 0.8, dry));
      float thick = fbm(n * 4.2 + sw * 3.6 + uT * 0.04);
      cloud = clamp(cloud + steam * smoothstep(0.66 - 0.2 * steam, 0.84 - 0.14 * steam, thick) * 0.92, 0.0, 1.0);
      vec3 white = light * diff * (0.72 + 0.42 * fbm(n * 14.0 + sw * 4.0));
      lit = mix(lit, white, cloud * 0.95);
      // late on, dust is blown over the dead land
      float dust = smoothstep(0.6, 0.95, dry) * (1.0 - lava) * smoothstep(0.52, 0.75, fbm(vec3(n.x * 3.0, n.y * 9.0, n.z * 3.0) + sw * 2.5 + uT * 0.07));
      lit = mix(lit, vec3(0.95, 0.68, 0.42) * light * diff, dust * 0.6);
      lit += mix(vec3(1.4, 0.24, 0.02), vec3(1.8, 1.05, 0.35), smoothstep(0.55, 1.25, hot)) * hot;
      float bare = smoothstep(0.7, 0.97, dry);             // (the air is gone)
      lit = mix(lit, vec3(0.86, 0.9, 0.97) * light * diff, steam * (0.16 + 0.4 * pow(1.0 - z, 1.5)));
      lit += air * pow(1.0 - z, 2.2) * (0.15 + diff) * (0.9 + steam * 1.1) * (1.0 - 0.72 * bare);
      col = mix(col, lit, smoothstep(1.0, 1.0 - 0.006 / max(R, 0.02), r));
    }
    float out_ = max(r - 1.0, 0.0);
    float gone = smoothstep(0.7, 0.97, dry);
    vec2 rim = d / (length(d) + 1e-5);
    float layers = mix(1.0, 0.45 + 1.1 * fbm(vec3(rim * 4.0, out_ * 9.0 - uT * 0.35)), steam);
    float side_ = mix(smoothstep(-0.6, 0.5, dot(vec3(rim, 0.0), L)), 1.0, steam * 0.5);
    col += air * exp(-out_ / mix(0.045 + 0.17 * steam, 0.02, gone)) * smoothstep(0.985, 1.0, r) * (mix(0.55, 0.22, gone) + 0.4 * steam) * layers * side_;
  }

  // a small rocky planet near the Sun
  void rocky(inout vec3 col, vec2 q, vec2 c, float R, int which, vec3 L, float alpha) {
    vec2 d = q - c;
    float r = length(d) / R;
    if (which == 1 && r >= 1.0) col += vec3(0.95, 0.6, 0.28) * exp(-(r - 1.0) / 0.07) * smoothstep(-0.4, 0.7, dot(d / length(d), L.xy)) * 0.55 * alpha; // (the haze)
    if (r >= 1.0 || alpha <= 0.0) return;
    float z = sqrt(1.0 - r * r);
    vec3 flat_ = vec3(d / R, z);
    vec3 n = turned(flat_, uT * 0.08);
    vec3 s;
    if (which == 0) s = texture2D(uMercury, mapOf(n)).rgb;
    else {
      // thick clouds drawn into bands, swirled, fastest at the equator
      vec3 v = turned(n, uT * 0.12 * (1.0 - n.y * n.y));
      vec3 w = vec3(fbm(v * 3.0), fbm(v * 3.0 + 7.0), fbm(v * 3.0 + 13.0)) - 0.5;
      float bands = fbm(vec3(v.x * 2.2, v.y * 9.0 + abs(v.x) * 2.0, v.z * 2.2) + w * 3.4);
      float wisps = fbm(v * 11.0 + w * 6.0);
      s = mix(vec3(0.55, 0.33, 0.13), vec3(0.93, 0.72, 0.42), smoothstep(0.3, 0.62, bands));
      s = mix(s, vec3(1.08, 0.96, 0.74), smoothstep(0.55, 0.75, bands * 0.6 + wisps * 0.45));
      s *= 0.82 + 0.36 * wisps;
    }
    vec3 lit = s * (smoothstep(-0.15, 0.8, dot(flat_, L)) * 1.1 + 0.03) * vec3(1.0, 0.82, 0.68);
    if (which == 1) {
      float towards = smoothstep(-0.2, 0.9, dot(flat_, L));
      lit += vec3(1.3, 0.55, 0.16) * pow(1.0 - z, 2.2) * towards * 1.3;
    }
    col = mix(col, lit, smoothstep(1.0, 0.94, r) * alpha);
  }

  // where Mercury, Venus and the Earth stand, along the line away from the Sun
  vec3 heat(vec2 q, float s) {
    vec3 col = sky(q);
    float tall = step(uAspect, 1.0);
    // where things stand in the next picture: the eye travels there, nothing jumps
    vec2 from = mix(vec2(-uAspect * 0.34, 0.04), vec2(0.0, -0.17), tall);
    vec2 way = mix(vec2(1.0, 0.0), vec2(0.0, 1.0), tall);
    float len = mix(uAspect * 0.72, 0.56, tall);
    float small_ = min(0.022, uAspect * 0.04);
    float go = smoothstep(6.8, 9.6, s);
    float dry = smoothstep(1.4, 8.4, s);
    vec2 sun0 = vec2(uAspect * 0.5 - mix(0.22, 0.09, tall), mix(0.3, 0.33, tall));
    vec2 sun = mix(sun0, from, go);
    float sunR = mix(mix(0.062, 0.09, dry), len * 0.13, go);
    float R = min(0.29, uAspect * 0.39) * (1.0 + 0.01 * s);
    vec2 at = mix(vec2(0.0, mix(0.025, 0.055, tall)), from + way * len * 0.94, go);
    float er = exp(mix(log(R), log(small_ * 1.5), go));
    vec3 L = normalize(mix(vec3(0.62, 0.45, 0.6), vec3(-way * 0.92, 0.38), go));
    vec3 light = mix(mix(vec3(1.0, 0.98, 0.95), vec3(1.26, 1.04, 0.82), dry), vec3(1.2, 0.85, 0.65), go);
    // what is left of the water drifts off as a faint veil, away from the Sun
    vec2 away = normalize(at - sun);
    vec2 d = q - at;
    float along = dot(d, away) / er, side = dot(d, vec2(-away.y, away.x)) / er;
    float veil = smoothstep(3.4, 4.8, s) * (1.0 - smoothstep(6.8, 8.3, s));
    if (veil > 0.0 && along > -0.7) {
      float wide = 1.05 + max(along, 0.0) * 0.36;
      float x = side / wide;
      float bend = fbm(vec3(x * 1.7, along * 0.6 - uT * 0.5, 9.0)) - 0.5;
      float thread = fbm(vec3((x + bend * 0.7) * 5.5, along * 0.75 - uT * 1.1, 2.0));
      float body = exp(-x * x * 2.2) * 0.5 + exp(-pow((abs(x) - 0.75) * 3.6, 2.0)) * 0.7;
      float grown = smoothstep(0.0, 1.0, (s - 3.4) * 2.2 - max(along, 0.0) * 0.55);
      col += mix(vec3(0.85, 0.9, 1.0), vec3(0.4, 0.55, 1.0), smoothstep(0.5, 3.5, along)) * body * (0.12 + smoothstep(0.42, 0.72, thread)) * exp(-max(along, 0.0) * 0.3) * smoothstep(-0.7, 0.5, along) * smoothstep(0.96, 1.3, length(d) / er) * grown * veil * 0.85;
    }
    if (go > 0.0) {
      vec3 Lg = vec3(-way * 0.92, 0.38);
      rocky(col, q, from + way * len * 0.36, small_ * 0.75, 0, Lg, smoothstep(0.35, 0.9, go));
      rocky(col, q, from + way * len * 0.56, small_ * 1.25, 1, Lg, smoothstep(0.35, 0.9, go));
    }
    earth(col, q, at, er, max(dry, go), 0.0, L, light);
    star(col, q, sun, sunR, 0.0, 1.0 + dry * (1.0 - go) * 0.8);
    col += vec3(1.0, 0.55, 0.2) * exp(-length(q - sun) * 3.6) * 0.2 * dry * (1.0 - go);
    return col;
  }

  vec3 giant(vec2 q, float s) {
    float tall = step(uAspect, 1.0);
    vec2 from = mix(vec2(-uAspect * 0.34, 0.04), vec2(0.0, -0.17), tall);
    vec2 way = mix(vec2(1.0, 0.0), vec2(0.0, 1.0), tall);
    float len = mix(uAspect * 0.72, 0.56, tall);
    float small_ = min(0.022, uAspect * 0.04);
    vec2 me = from + way * len * 0.36, ve = from + way * len * 0.56, ea = from + way * len * 0.94;
    vec2 at = mix(vec2(uAspect * 0.16, 0.06), vec2(0.03, 0.21), tall);
    float er_ = min(0.19, uAspect * 0.3);
    float near = smoothstep(2.4, 5.4, s), on_ = smoothstep(6.9, 9.4, s);
    vec2 focus = mix(mix(vec2(0.0), ve, near), ea, on_);
    vec2 screen = mix(mix(vec2(0.0), vec2(0.02, 0.06), near), at, on_);
    float zoom = exp(mix(mix(0.0, log(2.7), near), log(er_ / (small_ * 1.5)), on_));
    // the picture trembles as each world is taken
    float shake = exp(-pow((s - 4.6) * 2.6, 2.0)) * 0.5 + exp(-pow((s - 6.35) * 2.0, 2.0));
    q += vec2(sin(uT * 61.0), cos(uT * 47.0)) * 0.012 * shake;
    vec2 shown = q;
    q = focus + (q - screen) / zoom;
    vec3 col = sky(q) * mix(1.0, 0.7, on_);
    float grow = mix(smoothstep(0.0, 8.6, s), clamp(s / 8.6, 0.0, 1.0), 0.5);
    float R = len * mix(0.13, 0.72, grow * grow * 0.4 + grow * 0.6);
    float red = smoothstep(0.5, 5.0, s);
    vec3 L = vec3(-way * 0.92, 0.38);
    rocky(col, q, me, small_ * 0.75, 0, L, 1.0 - smoothstep(len * 0.35, len * 0.39, R));
    rocky(col, q, ve, small_ * 1.25, 1, L, 1.0 - smoothstep(len * 0.555, len * 0.6, R));
    // the Sun and the light on the Earth as the next picture has them
    vec2 sunN = mix(vec2(-uAspect * 0.5 - 0.35, -0.42), vec2(-0.3, -0.98), tall);
    float RN = mix(1.0, 0.95, tall);
    vec2 toN = normalize(at - sunN);
    vec2 sun = screen + (from - focus) * zoom;
    vec2 to = normalize(screen + (ea - focus) * zoom - sun);
    float Rs_ = exp(mix(log(R * zoom), log(RN), on_));
    vec2 edge = mix(sun + to * R * zoom, sunN + toN * RN, on_);
    vec2 centre = edge - normalize(mix(to, toN, on_)) * Rs_;
    earth(col, q, ea, small_ * 1.5, 1.0, on_, normalize(mix(L, vec3(-toN * 0.55, 0.85), on_)), mix(vec3(1.2, 0.85, 0.65), vec3(1.4, 1.0, 0.78), on_));
    star(col, q, focus + (centre - screen) / zoom, Rs_ / zoom, red, mix(1.0 + 0.4 * red, 1.25, on_));
    col += vec3(0.35, 0.07, 0.01) * exp(-length(shown - sunN) * 0.9) * 0.6 * on_;
    vec3 clean = col;
    for (int i = 0; i < 2; i++) {
      vec2 p = i == 0 ? me : ve;
      float size = small_ * (i == 0 ? 0.75 : 1.25);
      float dist = length(p - from);
      vec2 d = q - p;
      float l = length(d);
      // first the heat tears a tail of rock off it
      float close_ = smoothstep(len * 0.2, size * 0.5, dist - size - R) * (1.0 - smoothstep(0.0, size, R - dist));
      float along = dot(d, way) / size, side = dot(d, vec2(-way.y, way.x)) / size;
      // the night side glows with its own heat, so the world stays round
      col += vec3(0.42, 0.13, 0.035) * (0.65 + 0.7 * noise(vec3(d / size * 3.0, float(i)))) * smoothstep(1.02, 0.86, l / size) * smoothstep(-0.55, 0.45, along) * close_ * (1.0 - smoothstep(len * 0.0, len * 0.04, R - dist));
      if (close_ > 0.0 && along > -1.0 && along < 14.0) {
        float thread = fbm(vec3(side * 2.2 / (1.0 + max(along, 0.0) * 0.2), along * 0.8 - uT * 3.2, float(i) * 7.0));
        // it leaves the far side softly, round the edge of the world, never across its face
        float leave = smoothstep(-0.9, 1.3, along) * smoothstep(0.75, 1.45, l / size);
        col += vec3(1.4, 0.62, 0.2) * exp(-pow(side / (0.85 + max(along, 0.0) * 0.22), 2.0) * 1.6) * smoothstep(0.38, 0.75, thread) * exp(-max(along, 0.0) * 0.22) * leave * close_ * 1.6;
      }
      // then the flare: a burst, sparks flying off and a ring running out
      float since = (R - dist + size) / (len * 0.085);
      if (since > 0.0 && since < 4.0) {
        vec3 held = col;
        float flare = exp(-since * 1.7) * smoothstep(0.0, 0.18, since);
        vec2 out_ = d / (l + 1e-5);
        float rays = pow(noise(vec3(out_ * 7.0, float(i) * 3.0 + since * 0.6)), 3.0);
        // a ball of boiling fire that swells and tears apart
        float ball = fbm(vec3(d / size * 1.4 - out_ * since * 1.6, since * 1.3 + float(i) * 5.0));
        float wide = size * (1.0 + since * 1.7);
        col += vec3(1.7, 0.95, 0.4) * smoothstep(0.34, 0.74, ball) * exp(-l * l / (wide * wide)) * exp(-since * 0.75) * smoothstep(0.0, 0.18, since) * 1.7;
        col += vec3(1.5, 1.2, 0.85) * flare * (exp(-l * l / (size * size * 1.6)) * 2.2 + exp(-l / (size * 2.2)) * 0.5);
        col += vec3(1.3, 0.7, 0.28) * flare * rays * exp(-l / (size * (2.0 + since * 2.0))) * 1.2;
        // the front, torn, and glowing rubble flying off
        float edge = size * (1.0 + since * 3.2) * (1.0 + (noise(vec3(out_ * 5.0, since)) - 0.5) * 0.5);
        col += vec3(1.1, 0.6, 0.3) * flare * exp(-pow((l - edge) / (size * (0.15 + since * 0.3)), 2.0)) * smoothstep(0.3, 0.7, ball) * 1.4;
        vec2 cell = d / size * 2.4 / (1.0 + since * 2.2);
        vec2 id = floor(cell + float(i) * 13.0);
        vec3 r3 = texture2D(uNoise, (id + 0.5) / 256.0).rgb;
        float bit = smoothstep(0.14, 0.04, length(fract(cell + float(i) * 13.0) - 0.2 - r3.xy * 0.6)) * step(0.72, r3.z) * exp(-pow((l - size * (1.0 + since * 3.0)) / (size * (0.8 + since * 1.6)), 2.0));
        col += vec3(1.7, 1.05, 0.45) * bit * smoothstep(0.0, 0.3, since) * exp(-since * 0.6) * 1.6;
        col = mix(col, held, smoothstep(0.35, 1.0, since));   // (soon swallowed: no ring stays on the face of the Sun)
      }
    }
    col = mix(col, clean, smoothstep(0.0, 0.5, on_));      // (the last fire of the worlds is gone before the eye moves on)
    col += vec3(0.5, 0.22, 0.06) * shake * exp(-shake) * 0.35;
    return col;
  }

  vec3 before(vec2 q, float s) {
    float tall = step(uAspect, 1.0);
    vec2 sun = mix(vec2(-uAspect * 0.5 - 0.35, -0.42), vec2(-0.3, -0.98), tall);
    float R = mix(1.0, 0.95, tall) * (1.0 + 0.008 * s);
    float back_ = smoothstep(6.4, 8.4, s);
    float r0 = min(0.21, uAspect * 0.32);
    float zoom = exp(mix(0.0, log(r0 / R), back_));
    q = sun + (q - mix(sun, vec2(0.0, 0.07), back_)) / zoom;
    vec3 col = sky(q) * 0.7;
    star(col, q, sun, R, 1.0, 1.25);
    vec2 at = mix(vec2(uAspect * 0.16, 0.06), vec2(0.03, 0.21), tall) + vec2(0.0, 0.003) * s;
    float er = min(0.19, uAspect * 0.3) * (1.0 + 0.01 * s);
    vec2 away = normalize(at - sun);
    // what boils off the Earth is driven away from the Sun
    vec2 d = q - at;
    float along = dot(d, away) / er, side = dot(d, vec2(-away.y, away.x)) / er;
    if (along > -0.3 && along < 6.0) {
      float wide = 0.75 + max(along, 0.0) * 0.28;
      float thread = fbm(vec3(side * 3.2 / wide, along * 1.1 - uT * 0.9, 4.0));
      col += vec3(1.0, 0.36, 0.08) * exp(-pow(side / wide, 2.0) * 2.0) * smoothstep(0.42, 0.8, thread) * smoothstep(-0.3, 0.9, along) * exp(-max(along, 0.0) * 0.55) * 1.3;
    }
    earth(col, q, at, er, 1.0, 1.0, normalize(vec3(-away * 0.55, 0.85)), vec3(1.4, 1.0, 0.78));
    col += vec3(0.35, 0.07, 0.01) * exp(-length(q - sun) * 0.9) * 0.6;
    float since = s - 1.2;
    if (since > 0.0) {
      vec2 p = q - sun;
      float ang = atan(away.x * p.y - away.y * p.x, dot(p, away));
      float a = length(p) - R, b = ang * R;                 // (height over the surface, and to the side of the line to the Earth)
      float gap = length(at - sun) - R - er;
      float rise = pow(smoothstep(0.0, 4.2, since), 1.6);
      float top = gap * 0.94 * rise;
      float wide = er * 0.7 + top * 0.85;
      float torn = smoothstep(3.7, 5.3, since);             // (it breaks)
      vec2 warp = vec2(fbm(vec3(q * 9.0, uT * 0.5)), fbm(vec3(q * 9.0 + 7.0, uT * 0.5))) - 0.5;
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        float x = (b + warp.x * (0.07 + 0.12 * torn)) / (wide * (1.0 - 0.17 * k));
        if (abs(x) < 1.0) {
          float h = top * (1.0 - 0.2 * k) * pow(1.0 - x * x, 0.45);
          float off = a + warp.y * (0.06 + 0.16 * torn) - h;
          float thick = 0.012 + 0.03 * rise + 0.02 * torn;
          float flow = fbm(vec3(x * 7.0 - uT * 1.4 * (mod(k, 2.0) * 2.0 - 1.0), off * 30.0, k * 4.0));
          float line = exp(-off * off / (thick * thick * (off > 0.0 ? 0.5 : 3.0))) * smoothstep(0.3, 0.72, flow);
          float holes = mix(1.0, smoothstep(0.45, 0.68, fbm(vec3(q * 16.0 - away * since * 2.0, k))), torn);
          col += mix(vec3(1.9, 0.62, 0.12), vec3(1.6, 1.15, 0.6), smoothstep(0.55, 0.8, flow)) * line * holes * step(-0.02, a) * smoothstep(0.0, 0.3, since) * (1.0 - smoothstep(4.6, 6.0, since)) * 1.7;
        }
      }
      // the foot of it flashes, a glow fills the arch, and embers are thrown on
      col += vec3(1.6, 0.9, 0.4) * exp(-since * 1.6) * smoothstep(0.0, 0.15, since) * exp(-length(q - sun - away * R) / 0.11) * 1.4;
      col += vec3(1.0, 0.33, 0.06) * exp(-pow(b / wide, 2.0) * 2.2) * step(0.0, a) * smoothstep(top, top * 0.3, a) * fbm(vec3(b * 14.0, a * 14.0 - uT * 2.0, 2.0)) * rise * (1.0 - torn) * 0.9;
      vec2 cell = (vec2(a - max(since - 3.0, 0.0) * 0.035, b) * 70.0);
      vec3 r3 = texture2D(uNoise, (floor(cell) + 0.5) / 256.0).rgb;
      col += vec3(1.7, 0.9, 0.35) * smoothstep(0.22, 0.05, length(fract(cell) - 0.2 - r3.xy * 0.6)) * step(0.82, r3.z) * exp(-pow((a - top * (0.9 + 0.5 * torn)) / (0.04 + 0.05 * torn), 2.0)) * exp(-pow(b / wide, 2.0) * 2.0) * step(0.0, a) * rise * (1.0 - smoothstep(4.8, 6.4, since));
      // its light falls on the side of the Earth that faces it
      vec2 e = (q - at) / er;
      float r = length(e);
      float near = smoothstep(2.4, 4.2, since) * (1.0 - smoothstep(4.6, 6.4, since));
      col += vec3(1.6, 0.8, 0.35) * near * pow(max(dot(e / (r + 1e-4), -away), 0.0), 2.0) * exp(-pow((r - 1.04) / 0.11, 2.0)) * 1.3;
    }
    return col;
  }

  // where a point of the volume shows on the screen
  vec3 seen(vec3 v, vec2 c, float size) {
    float cy = cos(uYaw), sy = sin(uYaw);
    v = vec3(cy * v.x - sy * v.z, v.y, cy * v.z + sy * v.x);
    float cp = cos(uPitch), sp = sin(uPitch);
    v = vec3(v.x, cp * v.y + sp * v.z, cp * v.z - sp * v.y);
    float near = 3.0 / (3.0 + v.z);
    return vec3(c + v.xy * near * size, near);
  }
  // the light of the gas is evened out over time: no drop into the dark after the blow, no glare when the cloud opens
  vec4 gas() {
    float lift = mix(1.0, 2.0, smoothstep(30.4, 32.4, uT));
    lift = mix(lift, 0.66, smoothstep(36.0, 38.4, uT));
    lift = mix(lift, 1.05, smoothstep(39.4, 42.5, uT));
    vec4 g = texture2D(uGas, vUv);
    return vec4(g.rgb * lift, g.a);
  }

  // the shed layers: the giant falls in on itself, the gas bursts out, a tiny white star stays
  vec3 shells(vec2 q, float s) {
    vec2 c = vec2(0.0, 0.075);
    vec2 d = q - c;
    float l = length(d);
    vec4 g = gas();
    vec3 col = sky(q + vec2(uYaw, -uPitch) * 0.12) * g.a + g.rgb;
    float r0 = min(0.21, uAspect * 0.32);
    float born = smoothstep(0.75, 1.25, s);
    float pulse = 1.0 + 0.16 * sin(clamp(s / 0.9, 0.0, 1.0) * PI) - 0.05 * sin(s * 19.0) * (1.0 - smoothstep(0.0, 0.9, s));
    float left = 1.0 - smoothstep(0.8, 2.6, s);
    if (left > 0.0) {
      vec3 over = col;
      star(over, q, c, r0 * pulse * (0.04 + 0.96 * left), 1.0 - smoothstep(1.0, 2.4, s), 1.0 + born);
      col = mix(over, over + g.rgb * 0.6, born);
    }
    float since = s - 0.85;
    if (since > 0.0) {
      vec2 way = d / (l + 1e-5);
      // the blow: white light, a soft wave through space, glowing matter racing out
      col += vec3(1.6, 1.3, 0.95) * exp(-since * 3.2) * (exp(-l / (0.08 + since * 0.5)) * 1.5 + 0.3);
      float front = 0.05 + since * 0.62;
      float x = (l - front) / (0.015 + since * 0.05);
      col += vec3(0.55, 0.75, 1.0) * exp(-x * x * (x > 0.0 ? 4.0 : 0.35)) * exp(-since * 1.1) * 0.8;
      // embers: lumps of many sizes, each with its own speed and a short, bent trail, going from white-hot to red
      if (l < since * 0.75 + 0.06) {
        vec3 hot = mix(vec3(1.7, 1.3, 0.8), vec3(1.1, 0.34, 0.08), smoothstep(0.1, 1.3, since));
        float rough = noise(vec3(d * 260.0, since * 3.0));
        float grit = noise(vec3(d * 620.0, 4.0));
        float embers = 0.0;
        for (int i = 0; i < 64; i++) {
          vec3 r4 = texture2D(uNoise, vec2((float(i) + 0.5) / 256.0, 7.5 / 256.0)).rgb;
          float a4 = (float(i) + r4.x * 3.0) * 6.2832 / 64.0;
          vec2 dir = vec2(cos(a4), sin(a4));
          float speed = 0.09 + 0.6 * r4.y * r4.y;
          float along = dot(d, dir) - since * speed;
          float across = dot(d, vec2(-dir.y, dir.x));
          float size = (0.0012 + 0.0068 * r4.z * r4.z * r4.z) * (1.0 - 0.2 * min(since, 2.0));
          float lump = length(vec2(along * 0.75, across)) / (size * max(0.15, 2.4 * rough + 1.2 * grit - 0.8));
          float head = smoothstep(1.3, 0.5, lump);
          float tail = along < 0.0 ? exp(-across * across / (size * size * 0.18)) * exp(along / (0.004 + 0.012 * speed)) * 0.22 * grit : 0.0;
          embers += head * (0.55 + 0.9 * grit) + tail;
        }
        col += hot * min(embers, 1.4) * exp(-since * 0.95) * 2.2;
      }
    }
    float dwarf = smoothstep(1.8, 3.0, s);
    col += vec3(0.95, 0.98, 1.0) * smoothstep(0.0085, 0.0055, l) * 1.6 * dwarf;
    col += vec3(0.6, 0.78, 1.0) * (exp(-l / 0.014) * 0.8 + exp(-l / 0.07) * 0.18) * dwarf;
    return col;
  }

  // the gas far out gathers again, and in the middle of it a new star catches light
  vec3 anew(vec2 q, float s) {
    vec2 c = vec2(0.0, 0.075);
    vec2 d = q - c;
    float size = min(0.34, uAspect * 0.56);
    vec4 g = gas();
    vec3 col = sky(q + vec2(uYaw, -uPitch) * 0.12) * (1.0 + 0.3 * smoothstep(1.0, 6.0, s)) * g.a + g.rgb;
    float since = s - 6.2;
    float swell = smoothstep(3.6, 6.2, s);
    float l0 = length(d);
    col += vec3(0.55, 0.8, 1.0) * exp(-l0 / (0.012 + 0.02 * swell)) * swell * swell * (0.8 + 0.2 * sin(uT * (6.0 + swell * 14.0)));
    if (since > 0.0) {
      float on = smoothstep(0.0, 0.25, since);
      float blown = 1.0 - exp(-since * 0.8);
      vec2 way = d / (l0 + 1e-5);
      col += vec3(0.95, 0.98, 1.0) * on * (smoothstep(0.016, 0.009, l0) * 1.7 + exp(-l0 / 0.022) * 0.9);
      col += vec3(0.45, 0.68, 1.0) * on * exp(-l0 / 0.09) * 0.4;
      float beam = smoothstep(0.45, 0.85, fbm(vec3(way * 3.2, since * 0.2 + uYaw)));
      col += vec3(0.6, 0.8, 1.0) * on * beam * exp(-l0 / (0.08 + 0.08 * blown)) * 0.45;
      col += vec3(0.75, 0.88, 1.0) * on * exp(-since * 2.2) * exp(-l0 / (0.07 + since * 0.22)) * 1.1;
      vec2 cell = d * 46.0 / (1.0 + since * 1.6);
      vec3 r3 = texture2D(uNoise, (floor(cell) + 0.5) / 256.0).rgb;
      col += vec3(0.8, 0.9, 1.0) * smoothstep(0.16, 0.03, length(fract(cell) - 0.2 - r3.xy * 0.6) * (1.0 + since * 1.6)) * step(0.8, r3.z) * exp(-pow((l0 - since * 0.16) / (0.04 + since * 0.05), 2.0)) * on * exp(-since * 0.6) * 1.4;
    }
    // young stars deep inside, each in its own place in the volume
    for (int i = 0; i < 9; i++) {
      float k = float(i);
      vec3 at = vec3(sin(k * 2.4 + 1.0), cos(k * 3.7) * 0.7, sin(k * 5.3 + 2.0)) * (0.3 + 0.075 * k);
      vec3 p = seen(at, c, size);
      float born = smoothstep(2.0 + k * 0.6, 3.2 + k * 0.6, s);
      float l = length(q - p.xy) / p.z;
      col += mix(vec3(0.6, 0.8, 1.0), vec3(1.0, 0.85, 0.65), step(5.5, k)) * born * p.z * (exp(-l / 0.0028) * 1.5 + exp(-l / 0.022) * 0.25 * (0.8 + 0.2 * sin(uT * 1.7 + k)));
    }
    return col;
  }

  // one program for each picture (SHOT), and only the pictures on show are drawn: one program for all of them took far too long to make
  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  #if SHOT == 0
    vec3 col = heat(q, uT);
  #elif SHOT == 1
    vec3 col = giant(q, uT - 10.0);
  #elif SHOT == 2
    vec3 col = before(q, uT - 20.0);
  #elif SHOT == 3
    vec3 col = shells(q, uT - 29.0);
  #else
    vec3 col = anew(q, uT - 38.0);
  #endif
    // bright places keep their colour instead of burning out
    float m = max(max(col.r, col.g), col.b);
    float over = max(m - 0.75, 0.0);
    col *= (min(m, 0.75) + over / (1.0 + over * 2.2)) / max(m, 1e-4);
    col *= mix(0.5, 1.0, smoothstep(0.05, 0.3, vUv.y)); // (darker behind the text)
    col *= smoothstep(0.0, 1.2, uT);
    col += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 255.0;
    gl_FragColor = vec4(col * uW, 1.0);
  }`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function noiseTexture() {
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
    for (const [at, level] of points) g.gain.linearRampToValueAtTime(level, t0 + toReal(at));
    g.connect(master);
    return g;
  };
  const osc = (freq, into, from, to, type = "sine", end = freq) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0 + toReal(from));
    o.frequency.exponentialRampToValueAtTime(end, t0 + toReal(to));
    o.connect(into);
    o.start(t0 + toReal(from));
    o.stop(t0 + toReal(to) + 0.05);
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
    s.start(t0 + toReal(from));
    s.stop(t0 + toReal(to) + 0.05);
  };
  osc(49, swell([[3, 0.16], [20, 0.2], [28.7, 0.14], [29.4, 0.004], [30.2, 0.004], [34, 0.07], [44, 0.08], [56, 0]]), 0, 56);
  osc(98, swell([[4, 0.05], [27, 0.05], [29.2, 0]]), 0, 30, "triangle", 82);
  noise("highpass", 900, swell([[1, 0], [8, 0.07], [10, 0.02], [12, 0]]), 0.5, 12);
  noise("lowpass", 220, swell([[9.5, 0], [17, 0.9], [20, 0.55], [27, 0.6], [28.6, 0.5], [29.3, 0]]), 9.5, 30);
  osc(36, swell([[10, 0], [18, 0.22], [28, 0.16], [29.3, 0]]), 10, 30, "sine", 52);
  noise("bandpass", 420, swell([[21.1, 0], [21.3, 0.5], [22, 0.12], [25.4, 0.75], [27.4, 0]]), 21.1, 27.5);
  const throwOut = swell([[21.2, 0], [21.25, 0.4]]);
  throwOut.gain.exponentialRampToValueAtTime(0.001, t0 + toReal(23.4));
  osc(70, throwOut, 21.2, 23.5, "sine", 30);
  for (const at of [14.6, 16.3]) {
    const g = swell([[at, 0], [at + 0.03, 0.55]]);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + toReal(at + 2));
    osc(80, g, at, at + 2.1, "sine", 28);
  }
  // the surge into the second picture, the burst of the shells, and the new star
  noise("lowpass", 2600, swell([[8, 0], [10, 0.45], [11.5, 0]]), 8, 11.5);
  noise("lowpass", 1400, swell([[29.82, 0], [29.9, 1.0], [32, 0.1], [35, 0]]), 29.8, 35);
  noise("highpass", 600, swell([[41.6, 0], [44.2, 0.06], [44.25, 0.4], [46, 0]]), 41.6, 46);
  for (const [at, f] of [[29.85, 90], [44.2, 110]]) {
    const g = swell([[at, 0], [at + 0.03, 0.6]]);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + toReal(at + 3));
    osc(f, g, at, at + 3.1, "sine", 26);
  }
  for (const [i, f] of [220, 277.2, 329.6, 440].entries()) osc(f, swell([[31.8 + i * 0.4, 0], [34.2 + i * 0.3, 0.045], [37, 0.03], [40, 0]]), 29.5, 40);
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
    t.anisotropy = 4;
    return t;
  };
  const uniforms = { uT: { value: 0 }, uAspect: { value: 1 }, uNoise: { value: noiseTex }, uDay: { value: picture(phone ? "textures/earth_day.jpg" : "textures/earth_day_4k.jpg") }, uCloud: { value: picture("textures/earth_clouds.webp") }, uMercury: { value: picture("textures/mercury.jpg") }, uGas: { value: null }, uSpin: { value: 0 }, uYaw: { value: 0 }, uPitch: { value: 0 } };
  const geo = new THREE.PlaneGeometry(2, 2);
  const paint = new THREE.Scene();
  const shots = SHOTS.map((from, i) => {
    const material = new THREE.ShaderMaterial({ defines: { SHOT: i }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, uniforms: { ...uniforms, uW: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
    const quad = new THREE.Mesh(geo, material);
    quad.frustumCulled = false;
    paint.add(quad);
    return quad;
  });
  // the gas, into its own smaller picture
  const gasTarget = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const gasMaterial = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 34 : 60 }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: GAS, uniforms, depthTest: false, depthWrite: false });
  const gasScene = new THREE.Scene();
  const gasQuad = new THREE.Mesh(geo, gasMaterial);
  gasQuad.frustumCulled = false;
  gasScene.add(gasQuad);
  uniforms.uGas.value = gasTarget.texture;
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
  const hint = el("div", null, tx.turn);
  hint.style.cssText = "position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top, 0px) + 66px);text-align:center;font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#bcd2ff;pointer-events:none;opacity:0;transition:opacity .6s";
  root.style.touchAction = "none";
  root.style.cursor = "grab";
  root.append(canvas, title.canvas, timeEl, note, endBox, hint, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    renderer.setPixelRatio(fine);
    renderer.setSize(innerWidth, innerHeight, false);
    uniforms.uAspect.value = innerWidth / innerHeight;
    const small_ = phone ? 0.55 : 0.6;
    gasTarget.setSize(Math.round(innerWidth * fine * small_), Math.round(innerHeight * fine * small_));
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

  // drag to turn the Earth and the gas; let go and it runs on for a while
  let yaw = 0, pitch = 0, vx = 0, vy = 0, held = null, turned = false;
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
    vx = vy = 0;
    root.setPointerCapture(e.pointerId);
    root.style.cursor = "grabbing";
  });
  root.addEventListener("pointermove", (e) => {
    if (!held || e.pointerId !== held.id) return;
    const now = performance.now(), dt = Math.max(0.008, (now - held.at) / 1000);
    const dx = ((e.clientX - held.x) / Math.min(innerWidth, innerHeight)) * 3, dy = ((e.clientY - held.y) / innerHeight) * 3;
    yaw += dx;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + dy));
    vx = vx * 0.4 + (dx / dt) * 0.6;
    vy = vy * 0.4 + (dy / dt) * 0.6;
    held = { id: held.id, x: e.clientX, y: e.clientY, at: now };
    if (Math.abs(dx) + Math.abs(dy) > 0.004) turned = true;
  });
  const letGo = () => {
    if (held && performance.now() - held.at > 90) vx = vy = 0; // (stopped before letting go)
    held = null;
    root.style.cursor = "grab";
  };
  root.addEventListener("pointerup", letGo);
  root.addEventListener("pointercancel", letGo);
  const glide = (dt) => {
    if (held) return;
    yaw += vx * dt;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + vy * dt));
    const slow_ = Math.exp(-dt * 1.3);
    vx *= slow_;
    vy *= slow_;
  };

  let t = 0, last = performance.now(), raf = 0, ended = false;
  let slow = 1 / 60, changed = performance.now() + 2000;
  const api = { hold: false, seek: (x) => (t = x) };
  if (new URLSearchParams(location.search).has("dev")) window.__future = api;
  const draw = () => {
    const T = toScene(t);
    uniforms.uT.value = T;
    uniforms.uSpin.value = -yaw;
    uniforms.uYaw.value = yaw + Math.max(0, T - 29) * 0.045;
    uniforms.uPitch.value = pitch;
    hint.style.opacity = !turned && T >= 32.5 ? 0.75 : 0;
    // each picture's share: one gives way to the next in a short while
    const step = THREE.MathUtils.smoothstep;
    shots.forEach((quad, i) => {
      const half = (k) => (k === 1 ? 0.45 : 0.7);
      const w = (i ? step(T, SHOTS[i] - half(i), SHOTS[i] + half(i)) : 1) * (i < SHOTS.length - 1 ? 1 - step(T, SHOTS[i + 1] - half(i + 1), SHOTS[i + 1] + half(i + 1)) : 1);
      quad.material.uniforms.uW.value = w;
      quad.visible = w > 0.001;
    });
    if (shots[3].visible || shots[4].visible) {
      renderer.setRenderTarget(gasTarget);
      renderer.render(gasScene, flat);
      renderer.setRenderTarget(null);
    }
    renderer.render(paint, flat);
    const k = WORD_AT.findIndex(([a, b]) => T >= a && T < b);
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (T - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - T) / 0.9)) : 0;
    title.draw(T, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
    let shot = 0;
    while (shot < SHOTS.length - 1 && T >= SHOTS[shot + 1]) shot++;
    if (timeEl.textContent !== tx.times[shot]) timeEl.textContent = tx.times[shot];
    endBox.classList.toggle("st-on", T >= END_AT);
    skip.style.display = T >= END_AT ? "none" : "";
  };
  const frame = (now) => {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!api.hold) t += dt;
    glide(dt);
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
  Promise.all([renderer.compileAsync(paint, flat), renderer.compileAsync(gasScene, flat), ...waiting]).then(ready, ready);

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
      for (const x of [geo, gasMaterial, gasTarget, ...shots.map((q) => q.material), noiseTex, uniforms.uDay.value, uniforms.uCloud.value, uniforms.uMercury.value]) x.dispose();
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
    yaw = pitch = vx = vy = 0;
    startSound();
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
