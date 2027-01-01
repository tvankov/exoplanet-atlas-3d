// Daphnis, a moon of eight kilometres in a gap of Saturn's rings. The Sun rises behind Saturn, waves of ice as high as mountains go by, a block
// as large as a lorry comes down without a sound, and one jump is enough to leave this world for ever.
// Two measures: the ground is in metres. Everything beyond it (rings, Saturn, the moon itself once one has left it) is laid round the eye, 20 units to a
// kilometre. Frame of the rings: x the way Daphnis flies, S towards Saturn, N north, out of the plane. The visitor stands at 55 degrees north, facing Saturn.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, mirror } from "./kit.js";
import { barren, broken, hung } from "./wild.js";
import { sounds, flare, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { iceGround, iceStuff, plume, cleft } from "./ice.js";

const S = V(0, 0.574, -0.819), N = V(0, 0.819, 0.574), KM = 20, MOON = 3.8, EDGE = 21, HOME = V(0, MOON * 0.574, MOON * 0.819), OUT = V(-21, -37, 16); // (HOME, OUT: places of the eye in x, S, N, kilometres)
const world = (q) => V(q.x, 0, 0).addScaledVector(S, q.y).addScaledVector(N, q.z);
// far things keep their order but none lies farther than 760 units, before the face of Saturn
const PRESS = "vec3 press(vec3 p) { float l = max(length(p), 0.001); return p * (760.0 * (1.0 - exp(-l / 760.0)) / l); }";
const WAVES = `
  float swell(float x) { return smoothstep(1.0, 17.0, x) * exp(-max(x, 0.0) / 190.0); }
  // the wake of the moon: crests that fan out, highest at the edge. In truth one wave is about 200 km long; here they stand five times closer together, as high as they are
  float beat(float x, float v) { return 6.2832 * x / (1.5 * (21.0 + v)) + 2.4; }
  float rise(float x, float v) { float w = swell(x); if (w < 0.002 || v > 42.0) return 0.0; float c = 0.5 + 0.5 * cos(beat(x, v)), torn = noise(vec3(x * 0.42, v * 0.44, 3.0)) * 0.62 + noise(vec3(x * 1.2, v * 1.3, 9.0)) * 0.30 + noise(vec3(x * 3.1, v * 2.6, 5.0)) * 0.08; return w * exp(-v / 7.5) * smoothstep(42.0, 30.0, v) * (5.2 * c * c * c * mix(0.95, 0.35 + 1.25 * torn, exp(-v / 6.0)) - 1.2); }
  float bulge(float x, float v) { return 3.4 * swell(x) * exp(-v / 14.0) * sin(beat(x, 0.0)); }`;

// ---- Saturn: belts as Cassini and Hubble saw them, a little flattened, the shadows of the rings on it, and round its night the thin line of all its dawns
export function saturnBall(radius, sun, day, up = N, to = "vec3(0.0, 0.574, -0.819)", across = "vec3(1.0, 0.0, 0.0)") { // (up: its pole, to: the way to it, across: along its rings)
  const m = new THREE.ShaderMaterial({
    uniforms: { uSun: { value: sun }, uN: { value: up }, uNoise: { value: filmNoise() }, uDay: day, uTime: { value: 0 } },
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = position / length(position); vec3 k = vec3(1.0, 0.902, 1.0); vN = normalize(mat3(modelMatrix) * (vP / k)); vec4 w = modelMatrix * vec4(position * k, 1.0); vW = w.xyz - modelMatrix[3].xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform vec3 uSun, uN; uniform float uDay, uTime; varying vec3 vP, vN, vW; ${FILM}
      float line(float y, float f) { return noise(vec3(y * f, 0.5, f * 0.37)) - 0.5; }
      float veil(float r) { return 0.10 * smoothstep(1.21, 1.29, r) * step(r, 1.53) + (1.25 + 0.5 * line(r, 40.0)) * smoothstep(1.515, 1.545, r) * smoothstep(1.965, 1.935, r) + 0.12 * smoothstep(1.945, 1.955, r) * step(r, 2.03) + 0.62 * smoothstep(2.01, 2.04, r) * smoothstep(2.285, 2.255, r); }
      void main() { vec3 p = normalize(vP), n = normalize(vN), v = normalize(cameraPosition * 0.0 - (vW + modelAt())); float mu = max(dot(n, v), 0.0);
        // the winds shear every cloud into threads along the belts; the edges of the belts curl a little
        float turn = uTime * 0.0006; vec3 q = vec3(p.x * cos(turn) - p.z * sin(turn), p.y, p.x * sin(turn) + p.z * cos(turn)); float curl = film4(q * vec3(9.0, 34.0, 9.0)) - 0.5, y = p.y + curl * 0.012 + (film4(q * vec3(31.0, 90.0, 31.0)) - 0.5) * 0.005, a = abs(y);
        vec3 c = mix(vec3(0.90, 0.73, 0.47), vec3(0.80, 0.63, 0.42), smoothstep(0.10, 0.26, a)); c = mix(c, vec3(0.86, 0.72, 0.49), smoothstep(0.26, 0.36, a)); c = mix(c, vec3(0.70, 0.61, 0.42), smoothstep(0.44, 0.58, a)); c = mix(c, vec3(0.55, 0.53, 0.40), smoothstep(0.62, 0.80, a)); c = mix(c, vec3(0.36, 0.41, 0.38), smoothstep(0.84, 0.97, a));
        c *= 1.0 + line(y, 14.0) * 0.20 + line(y, 37.0) * 0.17 + line(y, 95.0) * 0.12 + line(y, 240.0) * 0.07; c = mix(c, c * vec3(1.06, 0.95, 0.82), smoothstep(-0.2, 0.3, line(y, 21.0)));
        float thread = film4(q * vec3(26.0, 210.0, 26.0) + curl * 2.0) - 0.5, puff = smoothstep(0.62, 0.80, film4(q * vec3(44.0, 80.0, 44.0) + 7.0)) * smoothstep(0.35, 0.5, a) * smoothstep(0.75, 0.6, a); c *= 1.0 + thread * 0.16; c = mix(c, vec3(0.95, 0.87, 0.70), puff * 0.35);
        float d = dot(n, uSun), lit = smoothstep(-0.03, 0.12, d) * pow(max(d, 0.0) + 0.015, 0.72);
        // the rings stand between the Sun and the belts south of them
        vec3 at = p * vec3(1.0, 0.902, 1.0), s = vec3(dot(uSun, ${across}), dot(uSun, uN), -dot(uSun, ${to})); float t = -at.y / s.y; if (t > 0.0) lit *= mix(1.0, exp(-veil(length(at.xz + s.xz * t)) * 2.4), 0.92);
        vec3 warm = mix(vec3(1.0, 0.50, 0.22), vec3(1.0), smoothstep(0.0, 0.30, d)); vec3 col = c * warm * lit * (0.36 + 0.64 * pow(mu, 0.45)) * 1.75;
        // the night: a breath of light from the rings, and at its rim the air, shone through from behind
        col += c * vec3(0.016, 0.013, 0.010) * smoothstep(0.2, -0.2, d) * (0.4 + mu); float behind = max(dot(-v, uSun), 0.0), arc = pow(1.0 - mu, 7.0) * smoothstep(-0.55, 0.05, d);
        col += (vec3(1.5, 0.72, 0.30) * pow(behind, 5.0) * 2.6 + vec3(0.9, 0.55, 0.30) * 0.10) * arc; gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace("cameraPosition * 0.0 - (vW + modelAt())", "-vW - uAt").replace("uniform vec3 uSun, uN;", "uniform vec3 uSun, uN, uAt;"),
  });
  m.uniforms.uAt = { value: new THREE.Vector3() };
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 220, 140), m);
}

// ---- the air round the limb: red at the bottom, gold, then pale blue, and brightest where the Sun stands close behind it
export function airRim(radius, at, sun, up = N) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.035, 160, 100), new THREE.ShaderMaterial({ uniforms: { uSun: { value: sun }, uN: { value: up }, uC: { value: at }, uR: { value: radius } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vD; uniform vec3 uC; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - modelMatrix[3].xyz + uC; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vD; uniform vec3 uSun, uN, uC; uniform float uR; vec3 tall(vec3 p) { return p + uN * dot(p, uN) * (1.0 / 0.902 - 1.0); }
      void main() { vec3 d0 = normalize(vD), d = tall(d0), o = tall(-uC); vec3 c = o - d * dot(o, d) / dot(d, d); float h = length(c) / uR - 1.0; if (h < -0.004) discard; h = max(h, 0.0);
        float near_ = max(dot(d0, uSun), 0.0), lit = smoothstep(-0.30, 0.12, dot(normalize(c), uSun)), k = 0.10 * pow(near_, 3.0) + 1.1 * pow(near_, 26.0) + 5.0 * pow(near_, 240.0);
        vec3 col = vec3(1.0, 0.30, 0.08) * exp(-h / 0.0022) * 1.3 + vec3(1.0, 0.68, 0.32) * exp(-h / 0.0050) * 0.55 + vec3(0.42, 0.62, 1.0) * exp(-h / 0.0105) * 0.16; gl_FragColor = vec4(col * k * lit * 2.6, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  mesh.position.copy(at), (mesh.renderOrder = 1);
  return mesh;
}

// ---- diamond dust: tiny crystals that hang about over the ground, seen only where they flash up against the Sun
export function diamondDust(scene, light, phone) {
  const n = phone ? 2600 : 7000, random = rand(58), p = new Float32Array(n * 3), own = new Float32Array(n * 2), shape = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) p.set([random() * 36, random() ** 1.5 * 22, random() * 36], i * 3), own.set([random(), random()], i * 2);
  shape.setAttribute("position", new THREE.BufferAttribute(p, 3)), shape.setAttribute("own", new THREE.BufferAttribute(own, 2));
  const points = new THREE.Points(shape, new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uHigh: { value: 900 }, uSunW: light.sun, uDay: light.day, uTint: light.tint }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 own; uniform float uTime, uHigh, uDay; uniform vec3 uSunW; varying float vLit;
      void main() { vec3 w = position + vec3(-0.16, 0.02, 0.05) * (0.5 + own.x) * uTime; w.xz = mod(w.xz - cameraPosition.xz, 36.0) - 18.0 + cameraPosition.xz; w.y = mod(w.y, 22.0) - 1.0; vec3 to = w - cameraPosition; float d = length(to), px = (0.0035 + 0.009 * own.x * own.x * own.x) * projectionMatrix[1][1] * uHigh * 0.5 / d;
        float to_ = max(dot(to / d, uSunW), 0.0), flash = pow(0.5 + 0.5 * sin(uTime * (0.7 + 1.9 * own.x) + own.y * 40.0), 14.0); vLit = uDay * min(1.0, px * px) * (0.035 + 0.5 * pow(to_, 5.0) + 3.2 * pow(to_, 40.0)) * (0.25 + 2.6 * flash) * smoothstep(18.0, 12.0, d) * smoothstep(0.5, 1.6, d); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_PointSize = clamp(px * 1.6, 1.4, 5.0); }`,
    fragmentShader: "varying float vLit; uniform vec3 uTint; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uTint * vLit * exp(-r * r * 3.0) * max(0.0, 1.0 - r), 1.0);\n#include <colorspace_fragment>\n}" }));
  points.frustumCulled = false, scene.add(points);
  return points;
}

// ---- one side of the gap: the sheet of the ring from its edge on. side 1: towards Saturn, its waves run ahead; -1: outside, its waves trail behind
function ringSheet(side, phone, u) {
  const shape = new THREE.PlaneGeometry(2, 1, phone ? 300 : 460, phone ? 90 : 150).translate(0, 0.5, 0);
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    uniforms: { ...u, uSide: { value: side } }, transparent: true, side: THREE.DoubleSide,
    vertexShader: `uniform vec3 uS, uN, uEye; uniform float uSide; varying vec2 vRing; varying vec3 vTo; ${FILM} ${WAVES} ${PRESS}
      void main() { float x = 26.0 * sinh(5.4 * position.x), v = 6.0 * (exp(7.0 * position.y) - 1.0), s = ${EDGE.toFixed(1)} + v + bulge(x, v) + uSide * x * x / 273000.0; vec3 q = vec3(x * uSide, s * uSide, rise(x, v)) - uEye; vRing = vec2(x, v); vTo = q; vec3 p = ${KM.toFixed(1)} * (vec3(q.x, 0.0, 0.0) + uS * q.y + uN * q.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(press(p), 1.0); }`,
    fragmentShader: `uniform float uTime, uDay, uSide, uFront; uniform vec3 uSunR, uTint; varying vec2 vRing; varying vec3 vTo; ${FILM} ${WAVES}
      float seen(float f, float foot) { return 1.0 - smoothstep(0.30, 0.90, f * foot); }
      // As Cassini saw it from close by: nearly even, crossed by hair-fine lines. Every few dozen kilometres a wave of density, wound up by a moon outside the rings:
      // it sets in sharply and dies away inwards in ever closer lines
      float lines(float v, float foot) {
        float g = 0.0, f = 0.011, a = 0.050; for (int i = 0; i < 10; i++) { g += a * (noise(vec3(v * f, 0.5, float(i) * 7.3 + 1.0)) - 0.5) * seen(f, foot); f *= 2.45; a *= 1.06; }
        for (int k = 0; k < 2; k++) { float every = k == 0 ? 47.0 : 19.0, at_ = v + (k == 0 ? 31.0 : 9.0), id = floor(at_ / every), d = fract(at_ / every) * every, own = noise(vec3(id * 3.7, 2.5, float(k) * 9.0)), near_ = d / (k == 0 ? 6.5 : 2.4), freq = (k == 0 ? 0.42 : 1.1) * (1.0 + 0.10 * d);
          g += (k == 0 ? 0.20 : 0.10) * own * exp(-near_) * smoothstep(0.0, 0.06 + foot, d) * (0.55 + 0.45 * cos(6.2832 * d * freq) * seen(freq * 1.2, foot)); }
        return g; }
      // single pieces and shoals of them, as fine as the eye can part: ragged, a little drawn out along the way they fly
      float crowd(vec2 p, vec2 foot) { vec2 q = vec2(p.x * 0.96 + p.y * 0.28, p.y * 0.96 - p.x * 0.28) * vec2(0.55, 1.5); float fx = 0.7 * max(foot.x * 0.55, foot.y * 1.5), g = 0.0, f = 1.3, a = 0.075; for (int i = 0; i < 6; i++) { g += a * (noise(vec3(q * f, float(i) * 5.1)) - 0.5) * seen(f, fx); f *= 2.23; a *= 1.20; } return g; }
      // the pieces themselves: always as large as the eye can just tell apart, whatever the distance (cells that double in size step by step, one step fading into the next)
      vec3 dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      float pieces(vec2 p, vec2 foot) {
        float sum = 0.0, all = 0.02; for (int i = 0; i < 4; i++) { float n = float(i); vec2 l = log2(max(foot, vec2(1e-4)) * (1.7 + 0.5 * n)) + n * 0.25, k = floor(l), f = l - k, c = exp2(k - n * 0.25); float w = 4.0 * f.x * (1.0 - f.x) * 4.0 * f.y * (1.0 - f.y); all += w;
          float turn = 0.5 + n * 1.13; vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (p / c) + n * 17.3, id = floor(q); vec3 r = dice(id + (k.x * 7.0 + k.y * 3.0) * 13.0 + n * 31.0); if (r.z > 0.42) continue; // (most places are empty)
          vec2 at_ = fract(q) - 0.5 - (r.xy - 0.5) * 0.5; float t = r.z / 0.42, big = 0.24 + 0.24 * t; sum += w * smoothstep(big, big * 0.35, length(at_)) * (0.7 + 3.6 * t * t * t); }
        return sum / all; }
      void main() { float x = vRing.x, v = vRing.y, dist = length(vTo); vec2 foot = vec2(length(vec2(dFdx(x), dFdy(x))), length(vec2(dFdx(v), dFdy(v)))); vec3 look = vTo / dist, sun = vec3(uSunR.xy * uSide, uSunR.z), eye = vec3(look.xy * uSide, look.z); // (reckoned as if this were the inner side)
        // it streams past, and is laid anew before the shear smears it
        float rate = 0.55 * (21.0 + v) / 21.0, a = fract(uTime / 40.0), b = fract(uTime / 40.0 + 0.5), k = smoothstep(0.25, 0.75, abs(a * 2.0 - 1.0)); vec2 pa = vec2(x - rate * 40.0 * (a - 0.5), v), pb = vec2(x - rate * 40.0 * (b - 0.5) + 31.0, v + 11.0);
        float w = swell(x) * exp(-v / 7.5), wild_ = 0.36 + 1.6 * w + 0.4 * exp(-v / 1.5), g = mix(crowd(pa, foot), crowd(pb, foot), k), line_ = lines(v, foot.y);
        float bit = 0.0, much = 0.85 * smoothstep(74.0, 30.0, dist) * smoothstep(0.26, 0.60, min(foot.x, foot.y) / max(max(foot.x, foot.y), 1e-5));
        if (much > 0.01) bit = mix(pieces(pa, foot), pieces(pb, foot), k);
        float e = 0.10 + dist * 0.0035, h = rise(x, v), rx = (rise(x + e, v) - h) / e, rv = (rise(x, v + e) - h) / e; vec3 n = normalize(mix(normalize(vec3(-rx, -rv, 1.0)), vec3(0.0, 0.0, 1.0), 0.42)); // (a swarm has no skin: its slopes shade only softly)
        // the shadow of the crests: a walk from here towards the Sun
        float shade = 1.0, d = 0.35; for (int i = 0; i < ${phone ? 10 : 14}; i++) { float up = h + 0.10 + d * sun.z / 0.97, top = rise(x + sun.x * d, max(0.0, v + sun.y * d)); shade = min(shade, 1.0 - smoothstep(-0.05, 0.22 + d * 0.035, top - up)); d *= ${phone ? "1.50" : "1.33"}; }
        shade = mix(0.09, 1.0, shade);
        // no cloth but a swarm: the light strikes pieces at every depth and comes back from them (single scattering in a thin layer), or trickles through from the far side
        float thick = clamp(0.62 * (1.0 + line_ * 2.2 + g * wild_ * 2.6) + 0.5 * w, 0.05, 2.0), m0 = max(abs(dot(n, sun)), 0.03), mu = max(abs(dot(n, eye)), 0.03), same = smoothstep(-0.06, 0.06, -dot(n, eye) * dot(n, sun));
        float back = m0 / (m0 + 0.36 * mu) * (1.0 - exp(-thick * (1.0 / mu + 1.0 / m0))), gone_ = abs(m0 - mu) < 0.02 ? thick / m0 * exp(-thick / m0) : m0 / (mu - m0) * (exp(-thick / mu) - exp(-thick / m0)), light_ = mix(max(gone_, 0.0) * 1.5, back, same) * mix(0.86, 1.95, smoothstep(0.10, 0.65, mu)), glint = pow(max(dot(normalize(sun - eye), n), 0.0), 42.0) * same * (1.0 - 0.6 * w), ahead = pow(max(dot(eye, sun), 0.0), 7.0);
        vec3 tone = mix(vec3(0.76, 0.685, 0.60), vec3(0.95, 0.89, 0.81), clamp(0.42 + line_ * 3.2 + g * 1.2, 0.0, 1.0));
        // morning runs along the rings: the shadow of Saturn draws back over them, its border red as every dusk
        float past = x * uSide - uFront + v * 0.5; vec3 dawn = uDay * smoothstep(-90.0, 260.0, past) * mix(vec3(1.25, 0.46, 0.17), vec3(1.0, 0.985, 0.955), smoothstep(60.0, 1500.0, past));
        vec3 col = tone * dawn * (light_ * (0.62 + ahead * 0.50) * shade * exp(line_ * 5.0 + g * wild_ * 3.2) * mix(1.0, 0.62 + 1.9 * bit, much) + 0.012 + shade * glint * mix(0.48, 0.16 + 2.4 * bit, much) * (1.0 + line_ * 4.0)) + tone * vec3(0.010, 0.0085, 0.007);
        // the edge is as sharp as a knife where all is calm; where the waves break it is torn
        float rag = v - (0.05 + 1.3 * w) * clamp(0.5 - g * 4.5, 0.0, 1.0), edge = smoothstep(0.0, 0.04 + foot.y * 1.2 + 0.5 * w, rag), solid = 1.0 - exp(-thick / mu); solid *= mix(1.0, smoothstep(0.10, 0.75, bit * 0.8 + 0.45 + g * 3.0), smoothstep(0.25, 0.75, w) * min(1.0, much * 1.3));
        gl_FragColor = vec4(max(col, 0.0), edge * solid * smoothstep(2700.0, 900.0, abs(x)) * smoothstep(6300.0, 3500.0, v));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false, mesh.renderOrder = -1;
  return mesh;
}

// ---- the ice itself where one can still part it: tens of thousands of blocks at both edges, thickest where the waves break
function ringIce(phone, u) {
  const n = phone ? 60000 : 190000, random = rand(412), a = new Float32Array(n * 4), shape = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) a.set([random(), (random() ** 2.6) * 8 - 0.5, (random() + random() + random() - 1.5) * 0.9, random()], i * 4);
  shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)), shape.setAttribute("own", new THREE.BufferAttribute(a, 4));
  const points = new THREE.Points(shape, new THREE.ShaderMaterial({ uniforms: { ...u, uHigh: { value: 900 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 own; uniform vec3 uS, uN, uEye, uSunR; uniform float uTime, uHigh, uFront; varying float vLit, vOwn; varying vec3 vSun; ${FILM} ${WAVES} ${PRESS}
      void main() { float side = fract(own.w * 7.0) < 0.62 ? 1.0 : -1.0, v = own.y, x = mod(own.x * 150.0 + uTime * 0.55 * (21.0 + v) / 21.0, 150.0) - 4.0, w = swell(x), stir = w * exp(-max(v, 0.0) / 5.0), h = rise(x, max(v, 0.0)) + own.z * (0.02 + 1.1 * stir * stir) * (0.4 + own.w * own.w * 1.6); v = v > 0.0 ? v : v * (0.25 + 2.0 * w);
        vec3 q = vec3(x * side, (${EDGE.toFixed(1)} + v + bulge(x, max(v, 0.0))) * side, h) - uEye; float dist = length(q), size = 0.008 + 0.055 * pow(fract(own.w * 31.0), 6.0), px = size * projectionMatrix[1][1] * uHigh * 0.5 / dist;
        vec3 p = ${KM.toFixed(1)} * (vec3(q.x, 0.0, 0.0) + uS * q.y + uN * q.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(press(p) * 0.996, 1.0); gl_PointSize = clamp(px, 1.2, 18.0); vOwn = own.w;
        float sx = rise(x + 0.5, max(v, 0.0)) - rise(x, max(v, 0.0)), sv = rise(x, max(v, 0.0) + 0.5) - rise(x, max(v, 0.0)); vec3 sun = vec3(uSunR.xy * side, uSunR.z), nn = normalize(vec3(-sx, -sv, 0.5)); float shade = 1.0; for (int i = 0; i < 5; i++) { float d = 1.2 * pow(1.9, float(i)); shade = min(shade, 1.0 - smoothstep(0.0, 0.6, rise(x + sun.x * d, max(0.0, v + sun.y * d)) - h - d * sun.z)); }
        vLit = smoothstep(-90.0, 260.0, x * side - uFront + v * 0.5) * min(1.0, px * px / 1.6) * smoothstep(145.0, 85.0, x) * smoothstep(-4.0, 2.0, x) * (0.12 + shade * (0.35 + 0.9 * max(dot(nn, sun), 0.0))) * (0.35 + 0.9 * stir + 0.3 * own.w); vSun = normalize((viewMatrix * vec4(vec3(uSunR.x, 0.0, 0.0) + uS * uSunR.y + uN * uSunR.z, 0.0)).xyz); }`,
    fragmentShader: `uniform float uDay; uniform vec3 uTint; varying float vLit, vOwn; varying vec3 vSun;
      void main() { vec2 q = (gl_PointCoord - 0.5) * vec2(2.0, -2.0); float r = length(q) * (1.0 + 0.25 * sin(atan(q.y, q.x) * 3.0 + vOwn * 40.0)); if (r > 1.0) discard; vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))); float lit = 0.25 + 1.5 * max(dot(n, vSun), 0.0);
        gl_FragColor = vec4(vec3(0.98, 0.92, 0.83) * uTint * uDay * lit * 0.85, clamp(vLit, 0.0, 1.0) * smoothstep(1.0, 0.75, r));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  points.frustumCulled = false, points.renderOrder = 0;
  return points;
}

// ---- the moon as one sees it after leaving it: a lump with a bulge of ring ice round its middle
function moonBall(phone, u) {
  const shape = new THREE.SphereGeometry(1, phone ? 140 : 220, phone ? 90 : 150), at = shape.attributes.position, v = V(0, 0, 0), here = V(0, 0.574, 0.819), random = rand(66);
  const pits = Array.from({ length: 46 }, () => ({ n: V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), r: 0.075 + random() ** 2.4 * 0.24 }));
  // (its own axes are those of the rings: x, S, N)
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize(); const calm = smooth(v.distanceTo(here), 0.05, 0.5); let r = 1 + 0.13 * Math.exp(-((v.z / 0.15) ** 2)) + (noise(v.x * 1.7 + 4, v.y * 1.7 + v.z * 1.3) - 0.5) * 0.30 * calm + (noise(v.x * 5 + 4, v.y * 5 - v.z * 4) - 0.5) * 0.07 * calm;
    for (const { n, r: w } of pits) { const d = n.distanceTo(v) / w; if (d < 1.7 && n.distanceTo(here) > w * 1.8) r += w * (0.22 * Math.min(0, d * d - 1) + 0.09 * Math.exp(-(((d - 1) * 3.4) ** 2))); }
    at.setXYZ(i, v.x * r * MOON, v.y * r * MOON, v.z * r * MOON);
  }
  shape.computeVertexNormals();
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ uniforms: { ...u, uShow: { value: 0 } }, transparent: true,
    vertexShader: `uniform vec3 uS, uN, uEye; varying vec3 vO, vNr; ${PRESS} void main() { vO = position; vNr = normal; vec3 q = position - uEye; vec3 p = ${KM.toFixed(1)} * (vec3(q.x, 0.0, 0.0) + uS * q.y + uN * q.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(press(p), 1.0); }`,
    fragmentShader: `uniform vec3 uSunR, uTint, uEye; uniform float uDay, uShow; varying vec3 vO, vNr; ${FILM}
      float pit(vec3 p) { vec3 i = floor(p), f = fract(p) - 0.5; float r = 0.16 + 0.26 * noise(i * 7.7 + 3.0), d = length(f - (vec3(noise(i * 5.1 + 1.0), noise(i * 5.3 + 9.0), noise(i * 4.7 + 17.0)) - 0.5) * 0.5) / r; return r * (min(d * d - 1.0, 0.0) * 0.42 + 0.13 * exp(-pow((d - 1.0) * 4.0, 2.0))); }
      float bumps(vec3 p, float foot) { float h = 0.0, f = 0.9, a = 0.13, c = 1.1; for (int i = 0; i < 5; i++) { if (c * foot > 0.5) break; h += pit(p * c + float(i) * 2.3) / c * (1.0 - smoothstep(0.15, 0.5, c * foot)); c *= 2.7; } for (int i = 0; i < 9; i++) { if (f * foot > 0.7) break; h += a * (noise(p * f + float(i) * 3.7) - 0.5) * (1.0 - smoothstep(0.25, 0.7, f * foot)); f *= 2.17; a *= 0.51; } return h; }
      void main() { vec3 n = normalize(vNr); float foot = length(fwidth(vO)), e = max(0.0015, foot * 0.8), h = bumps(vO, foot); vec3 g = vec3(bumps(vO + vec3(e, 0.0, 0.0), foot), bumps(vO + vec3(0.0, e, 0.0), foot), bumps(vO + vec3(0.0, 0.0, e), foot)) - h; n = normalize(n - (g / e - n * dot(g / e, n)) * 0.9);
        float d = dot(n, uSunR), lit = max(d, 0.0) * smoothstep(-0.04, 0.22, dot(normalize(vNr), uSunR)); vec3 c = mix(vec3(0.70, 0.705, 0.71), vec3(0.60, 0.565, 0.52), smoothstep(0.40, 0.66, film4(vO * 0.55))) * (0.92 + 0.8 * h);
        vec3 col = c * uTint * uDay * (lit * 1.9 + 0.012) + c * vec3(0.040, 0.036, 0.031) * uDay; gl_FragColor = vec4(col, uShow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false, mesh.renderOrder = 6, mesh.visible = false;
  return mesh;
}

const BLOCK = [-5.4, -9.2], NEXT = [-14.2, -5.6], LATER = 22, PASS = 51, // (the second block strikes that many seconds after the first; at PASS a third one skims by)
   LEAP = { x: -1, z: 9, yaw: -0.12, pitch: -0.10, fov: 76 };
export const daphnis = {
  id: "daphnis", gravity: 0.00036, simGravity: 0.05, push: 0.7, speed: 1.6, reach: 42, pitch: 0.42, look: V(0, 40, -90),
  turning: true, still: true, spare: true, linger: [19, 15, 60, 34], hush: [0, 0, 17, 0], blocks: [], spots: [[3.4, -9.5, 3.5], [9.5, -4.5, 4], [-8.5, 6.5, 4], [-1, 11, 3]],
  shots: [{ x: 0, z: 5, yaw: 0.1, pitch: 0.42 }, { x: 1.5, z: -1, yaw: -0.36, pitch: 0.46 }, { x: 3, z: 0, yaw: -0.86, pitch: 0.36 }, { x: -7.6, z: 1.2, yaw: -0.22, pitch: 0.14 }],
  tourShots: [{ x: 1.5, z: -1, yaw: -0.40, pitch: 0.62, fov: 78 }, { x: 3, z: 0, yaw: -0.86, pitch: 0.36, fov: 70 }, { x: -7.6, z: 1.2, yaw: -0.22, pitch: 0.14, fov: 74 }, LEAP],
  height: heightOf({ seed: 521, rough: 0.5, bumps: 60, hills: 5, radius: 3800, shape: (x, z, h) => h + (1 - Math.abs(noise(x / 26 + 7, z / 26) * 2 - 1)) ** 2 * 1.6 - 0.8 + noise(x / 70, z / 70 + 3) * 5 * smooth(Math.hypot(x, z), 30, 120) }),
  text: {
    de: { title: "Daphnis: Mitten in Saturns Ringen", landing: "Du landest auf Daphnis, einem Mond, nicht größer als eine Kleinstadt. Noch ist es Nacht.", note: "Der Mond ist nur etwa acht Kilometer groß.", jumped: "Vorsicht: Mit einem kräftigen Sprung kämst du hier nie wieder herunter.",
      spots: [["Sonnenaufgang", "Hinter dem Saturn kommt die Sonne hervor. Erst glüht nur sein Rand. Dann leuchten die Ringe auf. Ein Tag dauert hier vierzehn Stunden, du siehst ihn im Zeitraffer."], ["Die Wellen", "Der kleine Mond zerrt am Rand der Ringe. Das Eis türmt sich zu Wellen auf, höher als die Zugspitze. In Wirklichkeit liegen sie weiter auseinander."], ["Der Eisblock", "Schau nach oben. Ein Brocken, groß wie ein Lastwagen. Nicht schneller als ein Jogger, und doch hält ihn nichts auf. Und er kommt nicht allein. In Wirklichkeit liegen zwischen solchen Treffern lange Pausen."], ["Der Sprung", "Jetzt spring. Dieser Mond ist zu schwach, um dich festzuhalten. Du steigst und steigst. Und unter dir liegt die Straße, die er sich durch die Ringe gebahnt hat."]] },
    en: { title: "Daphnis: inside Saturn's rings", landing: "You touch down on Daphnis, a moon no larger than a small town. It is still night.", note: "The moon is only about eight kilometres across.", jumped: "Careful: with a strong jump you would never come down again here.",
      spots: [["Sunrise", "The Sun comes out from behind Saturn. At first only its rim glows. Then the rings light up. A day here lasts fourteen hours; you see it in time-lapse."], ["The waves", "The little moon tugs at the edge of the rings. The ice piles up into waves thousands of metres high. In truth they lie farther apart."], ["The block of ice", "Look up. A block as large as a lorry. No faster than a jogger, and yet nothing stops it. And it does not come alone. In truth there are long pauses between such hits."], ["The leap", "Now jump. This moon is too weak to hold you. You rise and rise. And below you lies the road it has cleared for itself through the rings."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(91), loud = sounds(quiet), time = { value: 0 }, day = { value: 0 }, tint = { value: new THREE.Color(1, 1, 1) };
    // (Daphnis flies towards +x, so it leaves the shadow of Saturn on that side: the Sun rises to the right of it)
    // the Sun goes round by 14 hours a day: `hour` is its angle from Saturn, at 24.6 degrees it comes out from behind it
    const sun = V(0, 1, 0), sunR = { value: V(0, 1, 0) }, light = { sun: { value: sun }, day, tint }; let hour = 19;
    const point = () => { const a = (hour * Math.PI) / 180; sunR.value.set(Math.sin(a) * 0.9887, Math.cos(a) * 0.9887, 0.15), sun.copy(world(sunR.value)).normalize(); };
    point(), (LEAP.fov = phone ? 92 : 76); // (a narrow picture must take in both Saturn and the Sun)
    const floor = iceGround({ renderer, phone, light }), place = barren(ctx, { sun: sun.clone(), light: 0, fill: [0xc4d0dc, 0xa8a498, 1], maps: { base: [206, 200, 190], spread: 26, stones: 0, pits: 0, seed: 523 }, rocks: 0xffffff, big: 2.2, many: 0.62, half: phone ? 600 : 1000, relief: floor.options });
    floor.lay({ scene, land: place.land, height });
    const fill = scene.children.find((o) => o.isHemisphereLight), sky = scene.children.find((o) => o.children.some((c) => c.renderOrder === -2)), tiles = floor.tiles;
    const lamp = new THREE.DirectionalLight(0xffffff, 0); lamp.castShadow = true, lamp.shadow.mapSize.setScalar(phone ? 1024 : 2048), Object.assign(lamp.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 }), (lamp.shadow.bias = -0.0004), (lamp.shadow.normalBias = 0.04), scene.add(lamp);
    // the pieces of ice that lie about
    const lying = iceStuff(tiles, light, { bed: true }); let kind = 0;
    scene.traverse((o) => { if (!o.isInstancedMesh) return; o.geometry.dispose(), (o.geometry = broken(1500 + kind++ * 13, kind <= 3 ? 3 : kind <= 6 ? (phone ? 6 : 9) : 2)), (o.material = lying), (o.castShadow = kind <= 6), (o.receiveShadow = true); });

    // ---- the sky
    const far = new THREE.Group(), eyeR = { value: HOME.clone() }, u = { uTime: time, uDay: day, uTint: tint, uNoise: { value: filmNoise() }, uSunR: sunR, uS: { value: S }, uN: { value: N }, uEye: eyeR };
    const spot = hung(S, 52), saturn = saturnBall(spot.radius, sun, day); saturn.position.copy(spot.at), saturn.material.uniforms.uAt.value.copy(spot.at), saturn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), N, S.clone().negate()));
    const front = { value: 9000 }, ringDay = { value: 0 }, ur = { ...u, uDay: ringDay, uFront: front }, air = airRim(spot.radius, spot.at, sun), inner = ringSheet(1, phone, ur), outer = ringSheet(-1, phone, ur), ice = ringIce(phone, ur), moon = moonBall(phone, u); scene.add(far), far.add(saturn, air, inner, outer, ice, moon); const glitter = diamondDust(scene, light, phone);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 28, 25), fog: false })), halo = flare(620, 0xfff0dc, 1.5), blazing = flare(1500, 0xffc890, 1.0); far.add(disc, halo, blazing); halo.renderOrder = blazing.renderOrder = 3;

    // ---- blocks of ice that drift by, no two alike, near ones and many far ones
    const drift = phone ? 90 : 170, stuff = iceStuff(tiles, light, { glass: 0.75 }), swarm = [0, 1, 2].map((i) => { const mesh = new THREE.InstancedMesh(broken(1700 + i * 31, phone ? 6 : 9), stuff, drift / 3 | 0); mesh.frustumCulled = false, scene.add(mesh); return mesh; });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), size = V(1, 1, 1), at = V(0, 0, 0), fly = Array.from({ length: (drift / 3 | 0) * 3 }, () => { const deep = random() ** 0.7; return { x: random() * 460 - 230, y: 12 + deep * 90 * (0.3 + random()), z: -26 - deep * 230, s: (0.10 + random() ** 5 * 2.4) * (0.7 + deep), a: random() * 6.3, b: random() * 6.3, w: random() - 0.5, v: 2.6 + random() * 1.8 }; });
    // ---- a block that comes down, ploughs in and breaks: `spot` where, `k` how large, `from` out of which direction
    const crash = ({ spot, k = 1, seed, detail, yaw = 0, side, from, deep = 0.34, halves }) => {
      // the great one, five metres long, and the powder it throws up
      const split = side.normalize(), two = cleft(seed, detail, split, deep, halves), solid = iceStuff(tiles, light, { glass: 0.95, fresh: true }), great = new THREE.Mesh(two.body, solid), part = new THREE.Mesh(two.part, solid), low = (height.surface ?? height)(...spot), rest = V(spot[0], low + 1.42 * k, spot[1]); great.scale.set(2.9, 2.1, 2.2).multiplyScalar(k), great.castShadow = great.receiveShadow = true, great.frustumCulled = false, scene.add(great), part.castShadow = part.receiveShadow = true, part.frustumCulled = false, scene.add(part);
      { // how high it must lie so that its lowest corner just touches the ground (then it sinks in a little)
        great.position.set(spot[0], 0, spot[1]), great.rotation.set(0.25, 0.65 + yaw, -0.12), great.updateMatrixWorld(); const p = great.geometry.attributes.position; let gap = 1e9; for (let i = 0; i < p.count; i++) { size.fromBufferAttribute(p, i).applyMatrix4(great.matrixWorld); gap = Math.min(gap, size.y - (height.surface ?? height)(size.x, size.z)); } (rest.y = -gap); }
      const blockWay = from.normalize(); // (where it comes from)
      // the wall of powder it pushes up, close round its foot
      const heap = (() => {
        const turns = phone ? 220 : 360, rings = phone ? 54 : 84, foot = new Float32Array(48).fill(0), low_ = height.surface ?? height, p = great.geometry.attributes.position, pos = [], rise = [], uv = [], index = [];
        great.position.copy(rest).addScaledVector(blockWay, -1.7 * k), great.updateMatrixWorld();
        for (let i = 0; i < p.count; i++) { size.fromBufferAttribute(p, i).applyMatrix4(great.matrixWorld); const x = size.x - great.position.x, z = size.z - great.position.z; if (Math.abs(size.y - low_(size.x, size.z)) < 0.35) { const b = Math.floor(((Math.atan2(z, x) / 6.2832 + 1) % 1) * 48) % 48; foot[b] = Math.max(foot[b], Math.hypot(x, z)); } }
        for (let k = 0; k < 6; k++) { const was = foot.slice(); for (let b = 0; b < 48; b++) foot[b] = 0.25 * was[(b + 47) % 48] + 0.5 * was[b] + 0.25 * was[(b + 1) % 48]; }
        for (let j = 0; j <= rings; j++) for (let i = 0; i <= turns; i++) {
          const a = (i % turns) / turns * 6.2832, f = a / 6.2832 * 48, b = Math.floor(f), R = foot[b % 48] + (foot[(b + 1) % 48] - foot[b % 48]) * (f - b), d = (-0.9 + (j / rings) ** 1.5 * 4.6) * k, x = great.position.x + Math.cos(a) * Math.max(0.1, R + d), z = great.position.z + Math.sin(a) * Math.max(0.1, R + d);
          const ray = 0.55 + 0.9 * noise(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 8), lump = noise(x * 2.3, z * 2.3) * 0.16 + noise(x * 6.1, z * 6.1) * 0.09 + noise(x * 15, z * 15) * 0.045, wall = (d < 0 ? 1 : Math.exp(-((d / (0.75 * k * ray)) ** 1.4))) * ray;
          pos.push(x, low_(x, z) - 0.03, z), rise.push(wall * (0.40 * k + lump) + 0.05 * Math.max(0, 1 - Math.max(0, d) / (2.6 * k)) * noise(x * 4, z * 4) - 0.05 * smooth(d, 2.4 * k, 3.7 * k)), uv.push(x / 3, z / 3);
        }
        for (let j = 0; j < rings; j++) for (let i = 0; i < turns; i++) { const a = j * (turns + 1) + i, c = a + turns + 1; index.push(a, a + 1, c, a + 1, c + 1, c); }
        const g = new THREE.BufferGeometry(); g.setIndex(index); const full = pos.slice(); for (let i = 0; i < rise.length; i++) full[i * 3 + 1] += rise[i];
        g.setAttribute("position", new THREE.Float32BufferAttribute(full, 3)), g.computeVertexNormals(), g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("rise", new THREE.Float32BufferAttribute(rise, 1)), g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(rise.length * 3).fill(1), 3));
        const it = floor.patch(g); scene.add(it.mesh), (it.mesh.visible = false), (it.places = []);
        // (where broken pieces lie in the wall: thickest at its crest, fewer and smaller ones farther out)
        for (let i = 0; i < (phone ? 150 : 330) * k * k; i++) { const j = Math.min(rings, Math.floor(rings * (0.30 + 0.62 * random() ** 1.5))), k = (j * (turns + 1) + Math.floor(random() * turns)) * 3; it.places.push({ at: V(full[k], full[k + 1], full[k + 2]), s: (0.03 + 0.30 * random() ** 5) * (j / rings > 0.75 ? 0.5 : 1) }); }
        return it;
      })();
      // those pieces: they come up with the wall and stay stuck in it
      const lumps = [0, 1, 2].map((i) => { const mesh = new THREE.InstancedMesh(broken(2300 + i * 19, 4), iceStuff(tiles, light, { glass: 0.7 }), Math.ceil(heap.places.length / 3)); mesh.castShadow = mesh.receiveShadow = true, mesh.frustumCulled = false, (mesh.visible = false), scene.add(mesh); return mesh; });
      const settle = (k) => { heap.places.forEach((h, i) => lumps[i % 3].setMatrixAt((i / 3) | 0, m.compose(at.copy(h.at).addScaledVector(V(0, 1, 0), -(1 - k) * 0.6 - h.s * 0.18), q.setFromEuler(turn.set(i * 1.7, i * 2.9, i * 0.8)), size.setScalar(h.s)))); for (const mesh of lumps) mesh.instanceMatrix.needsUpdate = true; };
      const dust = plume({ scene, light, at: V(spot[0], low + 0.05, spot[1]), n: (phone ? 14000 : 42000) * k * k | 0, ring: 1.8 * k });
      // splinters: small ones by the dozen, two great shards that break from its flank. Nothing slows them, they fly and tumble on
      const bits = (phone ? 40 : 84) * k, chips = [0, 1, 2].map((i) => { const mesh = new THREE.InstancedMesh(broken(2100 + i * 17, 3), stuff, bits / 3 | 0); mesh.castShadow = true, mesh.frustumCulled = false, scene.add(mesh); return mesh; });
      const flung = Array.from({ length: (bits / 3 | 0) * 3 }, (_, i) => { const a = random() * 6.2832, big = i === 1, v = big ? 0.55 : 0.25 + random() ** 2 * 2.6, up = big ? 0.75 : 0.35 + random() * 0.8, b = big ? 0.9 + i * 1.5 : a; return { at: V(Math.cos(b) * (big ? 1.9 : 1.7) * k, big ? 1.6 * k : 0.15, Math.sin(b) * (big ? 1.7 : 1.6) * k), go: V(Math.cos(b) * v, up * v, Math.sin(b) * v), s: big ? (0.62 - i * 0.2) * k : 0.035 + random() ** 4 * 0.26, turn: V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), w: (0.4 + random() * 2.2) / (big ? 3 : 1), late: big ? 0.1 : random() * 0.5 }; });
      return (run, now) => { // `run`: seconds since it came into sight, at 17 it strikes
          const hit = run - 17, ahead = Math.max(0, -hit), plough = hit > 0 ? 1.7 * k * (1 - Math.exp((-2.2 * hit) / (1.7 * k))) : 0, lean = hit > 0 ? 1 - Math.exp(-hit / 1.3) : 0; great.visible = run > -1.5;
          great.position.copy(rest).addScaledVector(blockWay, 2.2 * ahead + 0.25 * Math.max(0, ahead - 6) ** 2 - plough), great.rotation.set(0.25 + ahead * 0.085 - 0.09 * lean, 0.65 + yaw + ahead * 0.13 - 0.10 * lean, -0.12 + ahead * 0.045 + 0.11 * lean), dust.set(hit > 0 ? hit : -1);
          { // a crack runs through it, then the upper part lifts off, turning slowly, and does not come back
            const go = Math.max(0, hit - 0.12), free = 0.05 * smooth(go, 0, 0.25) + 0.34 * Math.max(0, go - 0.35) * smooth(go, 0.35, 1.6); part.visible = great.visible, part.scale.copy(great.scale); great.updateMatrixWorld(), part.position.copy(two.other).applyMatrix4(great.matrixWorld); at.copy(split).applyEuler(great.rotation); part.position.addScaledVector(at, free), part.quaternion.setFromAxisAngle(size.set(0.35, 0.25, -0.9).normalize(), -0.16 * Math.max(0, go - 0.35) * smooth(go, 0.35, 2.5)).multiply(great.quaternion); }
          if (hit > 0 && hit < 6) settle(heap.grow.value); for (const mesh of lumps) mesh.visible = hit > 0;
          heap.mesh.visible = hit > 0, heap.grow.value = hit > 0 ? 1 - Math.exp(-hit / 0.55) : 0; if (hit >= 6 && !lumps.done) (lumps.done = true), settle(1); if (hit < 0) lumps.done = false; if (hit > 0 && hit < 3) { const by = 0.035 * Math.exp(-hit * 2.2); camera.position.y += tremble(now) * by, camera.position.x += tremble(now + 7) * by; }
          for (const mesh of chips) mesh.visible = hit > 0;
          if (hit > 0 && hit < 90) { flung.forEach((f, i) => { const s = Math.max(0, hit - f.late); chips[i % 3].setMatrixAt((i / 3) | 0, m.compose(at.copy(rest).addScaledVector(f.at, 1).setY(low + f.at.y).addScaledVector(f.go, s), q.setFromAxisAngle(f.turn, i + s * f.w), size.setScalar(s > 0 ? f.s : 0.0001))); }); for (const mesh of chips) mesh.instanceMatrix.needsUpdate = true; }
        if (run > 15) daphnis.blocks.push([spot[0], spot[1], 3.4 * k]);
      };
    };
    const first = crash({ spot: BLOCK, seed: 1911, detail: phone ? 28 : 48, side: V(0.50, 0.74, 0.45), from: V(-0.26, 0.84, -0.47) });
    const second = crash({ spot: NEXT, k: 0.8, seed: 1947, detail: phone ? 22 : 36, yaw: 1.9, deep: 0.14, halves: { up: 0.32, down: 0.24 }, side: V(0.49, 0.75, 0.43), from: V(-0.42, 0.74, -0.52) });
    // the third one does not strike: it skims by close over the ground, and its shadow runs along beneath it
    const skim = new THREE.Mesh(broken(1973, phone ? 18 : 34), iceStuff(tiles, light, { glass: 0.95 })), course = V(9, 0, -2.8).normalize(), nearest = V(-7.6, 0, -3.3), skimAt = (t) => { skim.position.copy(nearest).addScaledVector(course, 2.6 * t), (skim.position.y += 0.03 * t), skim.rotation.set(0.4 + t * 0.10, 1.1 + t * 0.16, -0.2 + t * 0.07); };
    skim.scale.set(1.75, 1.15, 1.30), skim.castShadow = skim.receiveShadow = true, skim.frustumCulled = false, (skim.visible = false), scene.add(skim);
    { // as low as it can go without touching anywhere on its way: a hand's breadth or two to spare
      const p = skim.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 300)); let gap = 1e9;
      for (let t = -14; t <= 14; t += 0.5) { skimAt(t), skim.updateMatrixWorld(); for (let i = 0; i < p.count; i += step) { size.fromBufferAttribute(p, i).applyMatrix4(skim.matrixWorld); gap = Math.min(gap, size.y - (height.surface ?? height)(size.x, size.z)); } }
      nearest.y = 0.40 - gap;
    }
    // the shine of Saturn and the rings, from that side and weak: it draws out the relief where no Sun gets
    const shine = new THREE.DirectionalLight(0xe9e6e0, 0); shine.position.set(-20, 46, -80), scene.add(shine);
    mirror(renderer, scene, 0x18130e, 0x8a7c68, sun, 0.22);

    let stage = -1, blockAt = null, turned = 0, leap = 0, seenYaw = null, before = null; const eye = V(0, 0, 0), aim = new THREE.Matrix4(), goal = new THREE.Quaternion(), own = new THREE.Quaternion(), dir = V(0, 0, 0), start = V(0, S.y, N.y).normalize(), end = OUT.clone().sub(HOME), long = end.length(), hide = [];
    end.normalize();
    let clear_ = false; const sharp = { ask: false };
    return {
      sharp,
      bloom: [0.34, 0.6, 0.88],
      update(dt, now, rig) {
        time.value = now, saturn.material.uniforms.uTime.value = now;
        if (before !== null && now < before - 1) (hour = 19), (blockAt = null), (leap = 0), (before = 0); // (from the start again)
        // ---- the day
        const jump = before === null ? 0 : Math.min(120, Math.max(0, now - before)); before = now;
        for (let left = jump; left > 0; left -= 0.5) { const step = Math.min(0.5, left), up = now > 13 || stage >= 0; hour = Math.max(hour, Math.min(stage < 2 && now < 46 ? 41 : 62, hour + step * (!up ? 0.10 : hour < 23.6 ? 0.95 : hour < 26.4 ? 0.40 : hour < 32 ? 0.75 : 1.1))); }
        point(); const out = smooth(hour, 24.3, 25.6), full = smooth(hour, 24.8, 33); day.value = 0.62 * out + 0.38 * full, (front.value = (25.0 - hour) * 1500), (ringDay.value = hour > 22 ? 1 : 0), tint.value.setRGB(1, 0.66 + 0.33 * full, 0.40 + 0.56 * full);
        lamp.color.copy(tint.value), (lamp.intensity = 2.55 * day.value * (1 + 0.5 * Math.exp(-(((hour - 25.8) / 0.8) ** 2)))), lamp.position.copy(sun).multiplyScalar(90), (fill.intensity = 0.04 + 0.20 * day.value), (scene.environmentIntensity = 0.5 * day.value), floor.update(rig.position.x, rig.position.z, sun);
        // ---- the block comes down
        if (blockAt === null && (stage === 2 || (now > 46 && stage < 0))) blockAt = now + 1.5;
        // it comes at the pace of a jogger and does not brake; the powder catches it, it ploughs in and leans over
        const run = blockAt === null ? -99 : now - blockAt; daphnis.blocks.length = 0, (shine.intensity = 0.42 * day.value), first(run, now), second(run - LATER, now);
        const by = run - PASS; skim.visible = by > -18 && by < 40; if (skim.visible) { skimAt(by); if (Math.abs(by) < 14) daphnis.blocks.push([skim.position.x, skim.position.z, 2]); }
        // on the tour the eye turns to the second one while it is still coming, then goes along with the third
        const after = Math.min(0.92, Math.max(-0.95, Math.atan2(rig.position.x - skim.position.x, rig.position.z - skim.position.z) + 0.22)), want = 0.92 * smooth(run, LATER + 6, LATER + 13);
        turned += ((stage === 2 ? want + (after - want) * smooth(by, -5, -2.5) : 0) - turned) * Math.min(1, dt * (2 + 4 * smooth(by, -3, -1.5) * (stage === 2 ? 1 : 0))); if (Math.abs(turned) > 1e-4) camera.rotation.y += turned;
        // ---- the leap: first metres, then kilometres
        const on = stage === 3; leap = on ? Math.min(70, leap + Math.min(jump, 30)) : Math.max(0, Math.min(leap, 24) - dt * 6); const t = Math.max(0, leap - 3.2), g = smooth(t, 0, 25), alt = t <= 0 ? 0 : Math.max(0, 0.002 * (Math.pow(long / 0.002, g) - 1));
        dir.copy(V(0, 0.574, 0.819)).lerp(end, smooth(alt, 0.4, 9)).normalize(), eyeR.value.copy(HOME).addScaledVector(dir, alt); eyeR.value.x += 4 * smooth(t, 20, 62); // (kilometres; at the end it drifts on quietly)
        const show = smooth(alt, 0.07, 0.24), gone = show >= 1; camera.position.y += Math.min(alt, 0.6) * 1000;
        if (alt > 0) { const w = smooth(t, 3, 20), e = camera.rotation, spin = Math.atan2(Math.sin(e.y - LEAP.yaw), Math.cos(e.y - LEAP.yaw)), nod = e.x - LEAP.pitch; // away from the ground the rings are what lies level
          const side = smooth(alt, 1.2, 34), look = V(0.02 + 0.66 * side, 1 - 0.26 * side, -0.27 - 0.62 * (1 - smooth(alt, 1.5, 40)) * smooth(alt, 0.02, 0.6)); aim.lookAt(V(0, 0, 0), world(look), N), goal.setFromRotationMatrix(aim), own.setFromEuler(turn.set(nod, spin, 0, "YXZ")), goal.multiply(own), camera.quaternion.slerp(goal, w); turn.order = "XYZ"; }
        moon.visible = show > 0, moon.material.uniforms.uShow.value = show, (moon.material.depthTest = gone), (moon.renderOrder = gone ? -2 : 6);
        if (gone || hide.length) { for (const o of hide.splice(0)) o.visible = true; if (gone) for (const o of scene.children) if (o !== far && o !== sky && o !== rig && !o.isLight && o.visible) (o.visible = false), hide.push(o); }
        if (!gone) clear_ = false; else if (!clear_ && alt > 3) clear_ = sharp.ask = true; // (up here little is left to draw)
        camera.updateMatrixWorld(), camera.getWorldPosition(eye), far.position.copy(eye), sky && sky.position.copy(eye).multiplyScalar(gone ? 1 : 0);
        disc.position.copy(sun).multiplyScalar(1470), disc.lookAt(eye), halo.position.copy(sun).multiplyScalar(700), blazing.position.copy(halo.position); const flash = Math.exp(-(((hour - 25.4) / 1.1) ** 2)); halo.material.opacity = Math.min(1, out * (0.6 + 0.6 * flash)), halo.scale.setScalar(620 * (1 + 0.9 * flash)), blazing.scale.setScalar(1500 * (1 + 0.5 * flash)), blazing.material.opacity = Math.min(1, 0.16 * smooth(hour, 21, 24.4) + 0.85 * flash + 0.16 * out);
        ice.material.uniforms.uHigh.value = glitter.material.uniforms.uHigh.value = renderer.domElement.height, (glitter.material.uniforms.uTime.value = now);
        // ---- what drifts by
        if (!gone) { fly.forEach((f, i) => { f.x -= f.v * dt; if (f.x < -230) f.x += 460; swarm[i % 3].setMatrixAt((i / 3) | 0, m.compose(at.set(f.x, f.y + Math.sin(f.x * 0.02 + f.a) * 3, f.z), q.setFromEuler(turn.set(f.a + now * f.w * 0.35, f.b + now * f.w * 0.5, f.a * 2)), size.setScalar(f.s))); }); for (const mesh of swarm) mesh.instanceMatrix.needsUpdate = true; }
        loud.rumble(0.05 + 0.22 * Math.exp(-((by / 2.2) ** 2)) + 0.10 * out * Math.exp(-Math.max(0, hour - 25) * 0.12) + 0.05 * smooth(alt, 0, 1), 44 + 14 * full), loud.hiss(alt > 0 ? 0 : 0.05 + 0.05 * Math.max(0, Math.sin(now * 1.25)), 620), run > 0 && (loud.hit("ice", run, 17, { volume: 0.6, pitch: 44, long: 3.4 }), loud.hit("crack", run, 17.05, { volume: 0.22, pitch: 170, sharp: 1100, long: 0.6 }), loud.hit("ice2", run, 17 + LATER, { volume: 0.6, pitch: 52, long: 3 }), loud.hit("crack2", run, 17.05 + LATER, { volume: 0.24, pitch: 190, sharp: 1300, long: 0.5 }));
      },
      telling: (dt, i) => (stage = i),
      dispose: () => (loud.stop(), floor.dispose()),
    };
  },
};
