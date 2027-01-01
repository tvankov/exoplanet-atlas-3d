// The capsule that comes home from the Moon: its skin outside, and inside the cockpit with two in their seats
import * as THREE from "three";
import { V, rand } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";
import { skinOf } from "./people.js";
import { surface, yard } from "./iss.js";
import { load } from "./extras.js";

// ---- a standard material whose colour, shine and relief are reckoned from the place on the body, so that nothing repeats
export function worked(look, o = {}, more = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() }, Object.assign(s.uniforms, more);
    s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = position;");
    s.fragmentShader = `varying vec3 vAt; float relief, metal_, rough_; vec3 glow_; ${Object.keys(more).map((k) => `uniform float ${k};`).join(" ")} ${FILM}
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        { relief = 0.0; metal_ = 0.0; rough_ = 0.7; glow_ = vec3(0.0); float px = length(fwidth(vAt)), near = 1.0 - smoothstep(0.004, 0.03, px); vec3 col = diffuseColor.rgb;
          ${look}
          diffuseColor.rgb = max(col, 0.0); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough_;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal_;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += glow_;
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          vec3 slope = sign(det) * (dFdx(relief) * a + dFdy(relief) * b);
          normal = normalize(abs(det) * normal - slope * min(1.0, 1.4 * abs(det) / (length(slope) + 1e-9))); }`);
  };
  m.customProgramCacheKey = () => look;
  return m;
}

// the back shell: squares of silvered tape, browned and blackened from below
const tape = (CHAR) => worked(`
  float a = atan(vAt.x, vAt.z), u = a / 6.2832 * 24.0, v = vAt.y / 0.46 + h21(vec2(floor(u), 1.0)); vec2 id = vec2(floor(u), floor(v)), f = fract(vec2(u, v)); float own = h21(id);
  float across = min(f.x, 1.0 - f.x) * max(length(vAt.xz), 0.3) * 0.262, along = min(f.y, 1.0 - f.y) * 0.46, seam = 1.0 - smoothstep(0.0015, 0.0015 + px, min(across, along));
  float crinkle = film4(vAt * 9.0 + own * 7.0);
  col = vec3(0.66, 0.67, 0.70) * (0.94 + 0.1 * own) * (0.9 + 0.2 * film4(vAt * 2.2)); metal_ = 0.96; rough_ = 0.2 + 0.07 * h21(id + 3.0) + 0.16 * crinkle;
  relief = (crinkle - 0.5) * 0.02 * near - seam * 0.004;
  // the heat licked up from the rim in tongues
  float lick = film4(vec3(a * 7.0, vAt.y * 0.8, 3.0)), soot = smoothstep(2.3, 0.7, vAt.y + (lick - 0.5) * 2.2);
  col = mix(col, vec3(0.30, 0.17, 0.07), smoothstep(0.05, 0.55, soot)); col = mix(col, vec3(0.035, 0.025, 0.02), smoothstep(0.55, 1.0, soot));
  metal_ = mix(metal_, 0.25, soot); rough_ = mix(rough_, 0.75, soot);
  // here and there a square is gone and the black tile shows
  if (own > 0.975 && vAt.y < 1.7) { col = vec3(0.03, 0.028, 0.026) * (0.7 + 0.6 * crinkle); metal_ = 0.1; rough_ = 0.8; relief -= 0.006; }
  // what she looks like once she has been through it: brown, streaked, torn open in places
  float burnt = uChar * smoothstep(0.18, 0.62, film4(vec3(a * 5.0, vAt.y * 0.9, 9.0)) + 0.18 * h21(id + 8.0));
  col = mix(col, mix(vec3(0.20, 0.11, 0.05), vec3(0.03, 0.022, 0.018), smoothstep(0.4, 0.7, film4(vAt * 3.0))), burnt * 0.92);
  col = mix(col, col * vec3(0.85, 0.66, 0.42), uChar * 0.55); metal_ = mix(metal_, 0.35, burnt); rough_ = mix(rough_, 0.62, burnt);
  col *= 1.0 - 0.3 * seam;`, { side: THREE.DoubleSide }, { uChar: CHAR });

// the heat shield: blocks that char
const shield = (HOT) => worked(`
  vec2 q = vAt.xz / 0.2; q.x += mod(floor(q.y), 2.0) * 0.5; vec2 id = floor(q), f = fract(q); float own = h21(id);
  float gap = 1.0 - smoothstep(0.006, 0.006 + px, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.2);
  float r = length(vAt.xz), a = atan(vAt.x, vAt.z), flow = film4(vec3(a * 14.0, r * 1.2, 5.0)), pit = film4(vAt * 38.0);
  col = mix(vec3(0.10, 0.055, 0.03), vec3(0.022, 0.016, 0.012), smoothstep(0.35, 0.65, film4(vAt * 1.6) * 0.6 + flow * 0.4)) * (0.75 + 0.5 * own);
  col = mix(col, vec3(0.19, 0.10, 0.045), smoothstep(0.62, 0.8, flow) * smoothstep(0.8, 2.3, r)); col *= 1.0 - 0.5 * gap;
  relief = (pit - 0.5) * 0.015 * near - gap * 0.006; rough_ = 0.92 - 0.3 * smoothstep(0.6, 0.8, pit);
  // and glows: white in the streams, dull red between them
  float stream = film4(vec3(a * 9.0, r * 2.0 - uGlow * 2.0, 7.0)), hot = uGlow * (0.45 + 0.85 * smoothstep(0.3, 0.75, stream) + 1.4 * gap);
  glow_ = (vec3(1.0, 0.24, 0.03) * hot + vec3(0.8, 0.42, 0.12) * hot * hot * 0.4) * 0.65;`, { side: THREE.DoubleSide }, { uGlow: HOT });

// ---- the fire of the entry: glowing gas with a real depth to it, looked through ray by ray. Round a shield 5 m wide at y = 0,
// the capsule above it, the wake trailing up and away
export function fireball(uFire, phone) {
  const eye = { value: V(0, 0, 0) }, uniforms = { uTint: uFire.uTint ?? { value: V(1.15, 0.45, 1.25) }, uStage: uFire.uStage, uTime: uFire.uTime, uHot: uFire.uHot, uNoise: uFire.uNoise, uEye: eye };
  const box = new THREE.BoxGeometry(13, 36, 13).translate(0, 15.5, 0);
  const mesh = new THREE.Mesh(box, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uHot, uStage; uniform vec3 uEye, uTint; varying vec3 vP; ${FILM}
      // how wide the capsule is at this height (nothing is seen through her)
      float body(float y) { if (y < 0.0 || y > 3.72) return -1.0; if (y < 0.68) return 2.5 * sqrt(y / 0.68); return y < 3.2 ? 2.48 - (y - 0.82) * 0.643 : 0.85; }
      void main() {
        vec3 way = normalize(vP - uEye), inv = 1.0 / way;
        vec3 a = (vec3(-6.5, -2.5, -6.5) - uEye) * inv, b = (vec3(6.5, 33.5, 6.5) - uEye) * inv, lo = min(a, b), hi = max(a, b);
        float t = max(max(max(lo.x, lo.y), lo.z), 0.0), end = min(min(hi.x, hi.y), hi.z);
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        vec3 sum = vec3(0.0); bool first = true;
        for (int i = 0; i < ${phone ? 34 : 46}; i++) {
          vec3 p = uEye + way * t;
          float r = length(p.xz), up = max(p.y - 0.7, 0.0);
          float dt = 0.26 + up * 0.085 + max(r - 4.0, 0.0) * 0.4;
          if (first) { t += dt * dither; first = false; p = uEye + way * t; r = length(p.xz); }
          if (t > end) break;
          if (r < body(p.y) - 0.04) break;
          float around = atan(p.z, p.x);
          vec3 glow = vec3(0.0);
          // ---- the shock in front of the shield: a thin white-hot cap a hand's breadth ahead, a violet rim beyond it
          float face = 0.68 * min(r * r / 6.25, 1.6), ahead = face - p.y;
          if (ahead > -0.25 && ahead < 1.5 && r < 4.2) {
            float n = film4(vec3(p.x * 2.6, p.y * 5.0 + uTime * 11.0, p.z * 2.6));
            float side = 1.0 - smoothstep(2.3, 3.5, r);
            float layer = exp(-pow((ahead - 0.14) / 0.2, 2.0)), bow = exp(-pow((ahead - 0.52 - 0.03 * r * r) / 0.11, 2.0));
            glow += vec3(1.0, 0.80, 0.55) * layer * side * (1.0 + 2.0 * n * n) * 0.85;
            glow += vec3(1.0, 0.45, 0.20) * bow * (1.0 - smoothstep(2.8, 4.0, r)) * (0.5 + n) * 0.6;
            glow += vec3(0.55, 0.25, 0.95) * exp(-pow((ahead - 0.78 - 0.04 * r * r) / 0.16, 2.0)) * side * 0.35;
          }
          // ---- round the shoulder and on behind: sheets of gas torn into threads
          if (p.y > -0.1 && r < 4.6 + up * 0.08) {
            float wide = 2.55 + 0.55 * exp(-up * 0.5) - 1.25 * smoothstep(0.5, 9.0, p.y) + 0.075 * up;
            vec3 q = vec3(cos(around) * 2.6, p.y * 0.30 - uTime * 3.4, sin(around) * 2.6) + vec3(r * 0.5);
            float roll = film4(q * 0.55 + 7.0);
            float n = film4(q + roll * 2.2);
            float thread = pow(ridge(vec3(around * 5.5 + roll * 3.0, p.y * 0.20 - uTime * 2.6, r * 1.3)), 7.0);
            float ragged = wide + (roll - 0.5) * (0.6 + up * 0.16);
            float sheet = exp(-pow((r - ragged) / (0.34 + up * 0.035), 2.0));
            float core = exp(-pow(r / (ragged * 0.8), 2.0)) * smoothstep(3.3, 6.0, p.y);
            float heat = exp(-up * 0.16);
            float amount = (sheet * (smoothstep(0.38, 0.78, n) * 1.5 + thread * 2.4) + core * smoothstep(0.42, 0.75, n) * 0.9) * exp(-up * 0.085) * (1.0 - smoothstep(23.0, 33.0, p.y));
            vec3 hue = mix(vec3(0.75, 0.09, 0.015), vec3(1.0, 0.36, 0.07), smoothstep(0.05, 0.5, heat));
            hue = mix(hue, vec3(1.0, 0.82, 0.55), smoothstep(0.6, 1.0, heat) * smoothstep(0.45, 0.8, n + thread));
            hue += vec3(0.25, 0.05, 0.5) * thread * exp(-up * 0.3);
            glow += hue * amount * smoothstep(-0.1, 0.5, p.y) * 0.75 * (0.45 + 0.55 * smoothstep(2.6, 4.6, p.y));
          }
          sum += glow * dt * smoothstep(3.0, 13.0, t); // (no white-out when the eye is turned into the trail)
          t += dt;
        }
        float flicker = 0.93 + 0.07 * sin(uTime * 47.0) * sin(uTime * 31.0);
        sum = mix(vec3(dot(sum, vec3(0.45, 0.4, 0.15))) * uTint, sum, uStage);
        vec3 col = 1.0 - exp(-sum * uHot * flicker * 0.55);
        gl_FragColor = vec4(col * 1.05, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false, mesh.renderOrder = 4;
  mesh.onBeforeRender = (renderer, scene, camera) => mesh.worldToLocal(eye.value.setFromMatrixPosition(camera.matrixWorld));
  return mesh;
}

export function capsuleShell() {
  const g = new THREE.Group(), y = yard(), CHAR = { value: 0 }, HOT = { value: 0 };
  const lathe = (points, material) => { const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, h]) => new THREE.Vector2(x, h)), 128), material); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); };
  lathe([[0, 0], [0.9, 0.06], [1.7, 0.24], [2.3, 0.48], [2.5, 0.68]], shield(HOT));
  lathe([[2.5, 0.68], [2.48, 0.82], [0.95, 3.2], [0.86, 3.35], [0.8, 3.7], [0, 3.72]], tape(CHAR));
  const LEAN = Math.atan(0.643), radius = (h) => 2.48 - (h - 0.82) * 0.643;
  // a thing on the slanted skin: round the body by a, up to height h, facing outwards
  const on = (a, h, fn) => y.frame([Math.sin(a) * radius(h), h, Math.cos(a) * radius(h)], [0, a, 0], () => y.frame([0, 0, 0], [-LEAN, 0, 0], fn));
  // windows: dark glass in a frame held by bolts
  for (const [a, h, w, t] of [[0.42, 1.95, 0.36, 0.3], [-0.42, 1.95, 0.36, 0.3], [1.45, 1.75, 0.24, 0.26], [-1.45, 1.75, 0.24, 0.26]])
    on(a, h, () => {
      y.box("strut", w + 0.09, t + 0.09, 0.05, [0, 0, 0.0], null, 0.015), y.box("dark", w, t, 0.02, [0, 0, 0.03], null, 0.008);
      for (let i = 0; i < 12; i++) { const k = (i / 12) * 6.2832; y.cyl("strut", 0.012, 0.012, 0.02, [Math.cos(k) * (w / 2 + 0.025), Math.sin(k) * (t / 2 + 0.025), 0.035], [Math.PI / 2, 0, 0], 8); }
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, t - 0.02), new THREE.MeshStandardMaterial({ color: 0x0a1018, roughness: 0.04, metalness: 0.9 }));
      pane.position.set(0, 0, 0.042);
      const holder = new THREE.Group(), in_ = new THREE.Group();
      holder.position.set(Math.sin(a) * radius(h), h, Math.cos(a) * radius(h)), holder.rotation.y = a, in_.rotation.x = -LEAN, in_.add(pane), holder.add(in_), g.add(holder);
    });
  // little steering nozzles, in pairs, in scorched rings
  for (const [a, h] of [[0, 1.2], [3.14, 1.2], [2.2, 1.5], [-2.2, 1.5], [0.9, 2.7], [-0.9, 2.7]])
    on(a, h, () => { for (const x of [-0.09, 0.09]) y.ring("strut", 0.055, 0.014, [x, 0, 0.012], null, 24), y.cyl("dark", 0.042, 0.03, 0.025, [x, 0, 0.012], [Math.PI / 2, 0, 0], 20); });
  // the hatch: a round door with its rim and handle
  on(2.75, 2.05, () => { y.ring("strut", 0.45, 0.022, [0, 0, 0.01], null, 64), y.ring("dark", 0.39, 0.008, [0, 0, 0.012], null, 64), y.grip([-0.14, 0, 0], [0.14, 0, 0], [0, 0, 1]); });
  // the ring at the shoulder, the collar and the bay for the parachutes on top
  y.ring("strut", 2.49, 0.025, [0, 0.82, 0], [Math.PI / 2, 0, 0], 160), y.ring("strut", 0.87, 0.04, [0, 3.34, 0], [Math.PI / 2, 0, 0], 72);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.3; y.cyl("strut", 0.13, 0.13, 0.16, [Math.sin(a) * 0.52, 3.76, Math.cos(a) * 0.52], null, 24), y.cyl("dark", 0.1, 0.1, 0.02, [Math.sin(a) * 0.52, 3.85, Math.cos(a) * 0.52], null, 24); }
  y.cyl("hull", 0.3, 0.34, 0.2, [0, 3.8, 0], null, 36), y.ring("strut", 0.26, 0.025, [0, 3.91, 0], [Math.PI / 2, 0, 0], 36);
  y.done(g);
  const bags = new THREE.Group(), rubber = worked(`float n = film4(vAt * 6.0); col = vec3(0.80, 0.23, 0.02) * (0.8 + 0.4 * n); relief = ridge(vAt * 7.0) * 0.02; rough_ = 0.45 + 0.2 * n;`);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.2832 + 0.2, bag = new THREE.Mesh(new THREE.SphereGeometry(0.52, 40, 28), rubber);
    bag.position.set(Math.sin(a) * 0.82, 3.72 + (i % 2) * 0.06, Math.cos(a) * 0.82), bag.castShadow = true, bags.add(bag);
    for (const turn of [0, Math.PI / 2]) { const belt = new THREE.Mesh(new THREE.TorusGeometry(0.522, 0.016, 8, 64), new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.8 })); belt.rotation.y = a + turn + 0.4; bag.add(belt); }
  }
  bags.visible = false, g.add(bags);
  return Object.assign(g, { bags, char: CHAR, hot: HOT });
}

// ---- the Earth by day from close above: NASA's picture of it, with finer clouds reckoned over it, their shadows and the blue haze of the air
export function dayEarth(radius, sun, phone) {
  const group = new THREE.Group();
  const uniforms = { uDay: { value: load(phone ? "earth_day_4k.jpg" : "earth_day_8k.jpg") }, uCloud: { value: load("earth_clouds.webp", false) }, uSun: { value: sun }, uTime: { value: 0 }, uNoise: { value: filmNoise() } };
  const vertexShader = "varying vec2 vUv; varying vec3 vN, vW, vP; void main() { vUv = uv; vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
  const ground = new THREE.Mesh(new THREE.SphereGeometry(radius, 192, 128), new THREE.ShaderMaterial({
    uniforms, vertexShader,
    fragmentShader: `uniform sampler2D uDay, uCloud; uniform vec3 uSun; uniform float uTime; varying vec2 vUv; varying vec3 vN, vW, vP; ${FILM}
      // the weather of the picture, broken up into billows, streets and wisps far finer than its own points
      float cloudAt(vec2 uv, vec3 p, float fine) {
        vec3 w = vec3(film4(p * 40.0), film4(p * 40.0 + 7.0), film4(p * 40.0 + 13.0)) - 0.5;
        float base = texture2D(uCloud, uv + w.xy * 0.006).r;
        float billow = film5(p * 190.0 + w * 3.0), crumb = film4(p * 720.0 + w * 6.0);
        float d = base * 1.25 + (billow - 0.5) * 0.85 * smoothstep(0.03, 0.4, base) + (crumb - 0.5) * 0.45 * fine * smoothstep(0.05, 0.35, base);
        return smoothstep(0.12, 0.95, d);
      }
      void main() {
        vec3 n = normalize(vN), eye = normalize(cameraPosition - vW), sun = normalize(uSun);
        float px = length(fwidth(vP)), fine = 1.0 - smoothstep(0.0005, 0.0025, px), light = dot(n, sun), day = smoothstep(-0.15, 0.3, light);
        vec3 land = texture2D(uDay, vUv).rgb;
        float sea = smoothstep(0.02, 0.1, land.b - land.r);
        land *= 0.82 + 0.36 * film4(vP * 420.0) * (1.0 - sea * 0.8);
        float cloud = cloudAt(vUv, vP, fine), shade = cloudAt(vUv - vec2(0.0016, 0.0009), vP - sun * 0.004, fine), self = cloudAt(vUv + vec2(0.0007, 0.0004), vP + sun * 0.0022, fine);
        vec3 col = land * (max(light, 0.0) * 1.25 + 0.04) * (1.0 - 0.55 * shade * (1.0 - cloud));
        col += vec3(1.0, 0.85, 0.6) * sea * (1.0 - cloud) * pow(max(dot(reflect(-sun, n + (vec3(film4(vP * 900.0), film4(vP * 900.0 + 5.0), film4(vP * 900.0 + 9.0)) - 0.5) * 0.06 * fine), eye), 0.0), 60.0) * 1.2;
        vec3 white = vec3(0.86, 0.88, 0.92) * (max(light, 0.0) * 1.15 + 0.08) * (1.0 + 0.5 * clamp(cloud - self, -0.35, 0.4)) * (0.88 + 0.18 * film4(vP * 500.0));
        col = mix(col, white, cloud * 0.97);
        // the air in between: the flatter the look, the bluer and paler all becomes
        float graze = 1.0 - max(dot(n, eye), 0.0);
        col = mix(col, vec3(0.22, 0.44, 0.82) * (0.25 + 0.75 * day), clamp(0.08 + 0.85 * pow(graze, 3.2), 0.0, 1.0) * day);
        gl_FragColor = vec4(col * (0.15 + 0.85 * day), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.03, 160, 96), new THREE.ShaderMaterial({
    uniforms: { uSun: uniforms.uSun }, vertexShader, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform vec3 uSun; varying vec3 vN, vW;
      void main() {
        vec3 n = normalize(vN), eye = normalize(cameraPosition - vW);
        float a = clamp(-dot(n, eye) / 0.235, 0.0, 1.0), lit = smoothstep(-0.25, 0.4, dot(n, normalize(uSun)));
        vec3 col = vec3(0.04, 0.12, 0.42) * smoothstep(0.0, 0.45, a) + vec3(0.16, 0.45, 0.95) * pow(a, 2.2) + vec3(0.55, 0.78, 1.0) * pow(a, 8.0) * 0.8;
        gl_FragColor = vec4(col * lit, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  group.add(ground, air);
  group.userData.uniforms = uniforms;
  return group;
}

// ---- what the metal in the cabin mirrors: its lamps, its dark corners, the bright window
export function cabinRoom(renderer) {
  const room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uNoise: { value: filmNoise() } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vD; ${FILM}
      void main() {
        vec3 d = normalize(vD);
        vec3 col = vec3(0.045, 0.048, 0.055) + vec3(0.16, 0.15, 0.13) * smoothstep(0.45, 0.75, film4(d * 3.5)) + vec3(0.06) * step(0.6, film4(d * 11.0));
        // the window ahead, long lamps in the corners, one above and one behind
        col += vec3(3.5, 2.3, 1.3) * smoothstep(0.93, 0.965, -d.z) * step(abs(d.x), 0.2);
        for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; col += vec3(2.4, 2.6, 2.9) * smoothstep(0.045, 0.012, abs(d.x - s * 0.72)) * smoothstep(0.65, 0.35, abs(d.y - 0.15)); }
        col += vec3(2.2, 2.0, 1.7) * smoothstep(0.90, 0.95, dot(d, normalize(vec3(-0.3, 0.85, 0.3)))) + vec3(1.4, 1.7, 2.4) * smoothstep(0.86, 0.95, dot(d, normalize(vec3(0.5, 0.1, 0.9))));
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  room.add(ball);
  const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.015).texture;
  maker.dispose(), ball.geometry.dispose(), ball.material.dispose();
  return map;
}

// machined aluminium: brushed, milled into a grid of triangles to save weight, rivets, scratches and the odd print of a glove
const aluminium = () => worked(`
  vec2 m = vAt.xy + vec2(vAt.z, -vAt.z) * 0.71; float big = film4(vAt * 2.1), smudge = smoothstep(0.55, 0.8, film4(vAt * 6.0 + 4.0));
  float brush = (noise(vec3(m.x * 9.0, m.y * 620.0, 2.0)) - 0.5) * (1.0 - smoothstep(0.0006, 0.003, px)) + (noise(vec3(m.x * 3.0, m.y * 150.0, 8.0)) - 0.5) * 0.6 * near;
  float scratch = smoothstep(0.83, 0.93, noise(vec3((m.x + m.y * 0.45) * 160.0, (m.y - m.x * 0.45) * 4.0, 5.0))) * near;
  // the triangles
  vec2 g = m / 0.085; float a = abs(fract(g.y / 0.866) - 0.5) * 0.866, b = abs(fract((g.y * 0.5 + g.x * 0.866) / 0.866) - 0.5) * 0.866, c = abs(fract((g.y * 0.5 - g.x * 0.866) / 0.866) - 0.5) * 0.866;
  float rib = min(min(0.433 - a, 0.433 - b), 0.433 - c) * 0.085, pocket = smoothstep(0.006, 0.0095, rib);
  col = mix(vec3(0.40, 0.41, 0.43), vec3(0.30, 0.29, 0.28), big) * (1.0 + 0.16 * brush + 0.22 * scratch) * (1.0 - 0.16 * pocket * near) * (1.0 - 0.12 * smudge);
  metal_ = 0.96; rough_ = clamp(0.24 + 0.14 * big + 0.2 * smudge + 0.07 * brush - 0.1 * scratch + 0.06 * pocket, 0.14, 0.7);
  relief = (-pocket * 0.0045 + brush * 0.00025) * near + (noise(vAt * 3.0) - 0.5) * 0.004;`);

// ---- streaks of damp air that rush up past her: so one sees how fast she falls, and how the parachutes hold her
export function wisps(count = 500) {
  const random = rand(9), at = new Float32Array(count * 3), how = new Float32Array(count);
  for (let i = 0; i < count; i++) { const a = random() * 6.28318, r = 7 + random() ** 1.4 * 60; at.set([Math.cos(a) * r, random() * 340, Math.sin(a) * r], i * 3), (how[i] = random()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3)), g.setAttribute("aHow", new THREE.BufferAttribute(how, 1));
  const uniforms = { uFast: { value: 0 }, uScale: { value: 800 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute float aHow; uniform float uFast, uScale; varying float vA;
      void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; vA = uFast * (0.07 + 0.2 * aHow) * smoothstep(3.0, 12.0, -v.z); gl_PointSize = min(110.0, (1.0 + 2.6 * aHow) * uScale / -v.z); }`,
    fragmentShader: `varying float vA;
      void main() {
        vec2 d = (gl_PointCoord - 0.5) * vec2(16.0, 2.0); float a = max(1.0 - dot(d, d), 0.0) * vA; if (a < 0.003) discard;
        gl_FragColor = vec4(0.93, 0.95, 0.99, a);
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  return { points, uniforms };
}

// ---- the sea she comes down on: long swell and short waves, the sky in it, the Sun in a thousand sparks, foam
const SWELL = [[0.83, 0.56, 41, 0.42], [-0.35, 0.94, 23.7, 0.21], [0.98, -0.2, 13.3, 0.125], [0.2, 0.98, 7.4, 0.08], [0.62, -0.79, 4.9, 0.052], [-0.91, 0.41, 3.1, 0.03], [0.45, 0.89, 57, 0.2]];
const WAVES = SWELL.map(([x, z, long, high]) => `{ vec2 d = normalize(vec2(${x.toFixed(2)}, ${z.toFixed(2)})); float k = ${(6.28318 / long).toFixed(5)}, p = dot(d, q) * k - uTime * sqrt(9.81 * k); float crest = exp(sin(p) - 1.0); h += ${high.toFixed(3)} * (crest * 2.0 - 0.93); slope += d * (${high.toFixed(3)} * 2.0 * k * crest * cos(p)); }`).join("\n");
export function ocean(parent, sun, phone) {
  const rings = phone ? 170 : 240, round = phone ? 160 : 224, at = [], index = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= round; i++) { const r = 1600 * (j / rings) ** 3, a = (i / round) * 6.28318; at.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let j = 0; j < rings; j++) for (let i = 0; i < round; i++) { const k = j * (round + 1) + i; index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), geometry.setIndex(index);
  const waves = WAVES;
  const uniforms = { uTime: { value: 0 }, uAge: { value: -1 }, uSun: { value: sun.clone().normalize() }, uNoise: { value: filmNoise() }, uLow: { value: new THREE.Color(0xb8d0e4) }, uMid: { value: new THREE.Color(0x6ea2d6) }, uTop: { value: new THREE.Color(0x1c4c98) }, uDeep: { value: new THREE.Color(0x052033) }, uGreen: { value: new THREE.Color(0x0c5a5c) }, uHaze: { value: new THREE.Color(0xa8c4de) } };
  const wave = `uniform float uTime; void swell(vec2 q, out float h, out vec2 slope) { h = 0.0; slope = vec2(0.0); ${waves} }`;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `${wave} varying vec3 vW; varying vec2 vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.0); float h; vec2 s; vQ = w.xz; swell(w.xz, h, s); float near_ = 1.0 - smoothstep(120.0, 420.0, length(w.xz)); w.y += h * near_; w.xz -= s * 0.9 * near_; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${wave} uniform vec3 uSun, uLow, uMid, uTop, uDeep, uGreen, uHaze; uniform float uAge; varying vec3 vW; varying vec2 vQ; ${FILM}
      vec3 sky(vec3 d) { float h = max(d.y, 0.0); vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.22, h)); c = mix(c, uTop, smoothstep(0.2, 0.75, h)); vec2 q = d.xz / (h + 0.12); float cloud = smoothstep(0.52, 0.74, film4(vec3(q * 0.9 + uTime * 0.004, 4.0))); c = mix(c, vec3(0.93, 0.95, 0.98), cloud * 0.75 * smoothstep(0.02, 0.2, h)); return c + vec3(1.0, 0.94, 0.82) * pow(max(dot(d, uSun), 0.0), 22.0) * 0.35; }
      void main() {
        vec3 eye = cameraPosition - vW; float far = length(eye); eye /= far;
        float h; vec2 slope; swell(vQ, h, slope);
        float px = length(fwidth(vW.xz)), calm = smoothstep(0.35, 3.2, px);
        // seen from high up the single waves are gone: what stays is where the wind lies heavier on the water
        slope *= 1.0 - calm; h *= 1.0 - calm;
        float gust = film4(vec3(vW.xz * 0.011, uTime * 0.02)) * 0.65 + film4(vec3(vW.xz * 0.047 + 9.0, uTime * 0.04)) * 0.35;
        // two dozen trains of ever shorter waves running with the wind, each gone before it could flicker
        vec2 q = vQ + (vec2(film4(vec3(vQ * 0.11, 1.0)), film4(vec3(vQ * 0.11, 6.0))) - 0.5) * 2.6;
        float rough = 0.0, len = 9.0;
        for (int i = 0; i < 18; i++) {
          float fi = float(i), turn = 0.62 + sin(fi * 12.9898) * 1.25, k = 6.28318 / len, show = 1.0 - smoothstep(0.05, 0.22, px / len);
          if (show > 0.0) {
            vec2 d = vec2(cos(turn), sin(turn));
            float ph = dot(d, q) * k - uTime * sqrt(9.81 * k) + fi * 4.7;
            slope += d * ((0.035 + 0.03 * min(len / 3.0, 1.0)) * exp(sin(ph) - 1.0) * cos(ph) * 1.7) * show;
          }
          rough += (1.0 - show) / 18.0;
          len *= 0.81;
        }
        calm = max(calm, rough * 0.8);
        calm = min(calm, 1.0);
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)), r = reflect(-eye, n); r.y = abs(r.y);
        float mirror = 0.02 + 0.98 * pow(1.0 - max(dot(n, eye), 0.0), 5.0);
        slope *= 0.6 + 0.8 * gust;
        n = normalize(vec3(-slope.x, 1.0, -slope.y)), r = reflect(-eye, n); r.y = abs(r.y); mirror = 0.02 + 0.98 * pow(1.0 - max(dot(n, eye), 0.0), 5.0);
        vec3 body = mix(uDeep, uGreen, smoothstep(0.0, 0.9, h) * 0.55 + 0.25 * pow(max(dot(eye, -uSun) + 0.6, 0.0), 2.0) * max(h, 0.0));
        vec3 col = mix(body, sky(r), mirror * (1.0 - 0.45 * calm) * (0.75 + 0.5 * smoothstep(0.3, 0.7, gust)));
        col += vec3(1.0, 0.93, 0.78) * (pow(max(dot(r, uSun), 0.0), mix(420.0, 60.0, calm)) * mix(7.0, 1.1, calm));
        // foam: a few white caps, and the churn where she went in
        float lace = film4(vec3(vW.xz * 1.1, uTime * 0.3)), fine = mix(film4(vec3(vW.xz * 2.6, uTime * 0.45)), 0.5, smoothstep(0.08, 0.3, px));
        float caps = smoothstep(0.62, 0.95, h) * smoothstep(0.55, 0.72, lace) * smoothstep(0.45, 0.65, fine);
        float churn = 0.0;
        // the wind draws the old foam out into thin streaks
        vec2 wq = mat2(0.83, -0.56, 0.56, 0.83) * vQ; caps = max(caps, smoothstep(0.68, 0.8, film4(vec3(wq.x * 0.045, wq.y * 0.6, 1.0))) * smoothstep(0.5, 0.72, fine) * 0.45 * (1.0 - calm));
        if (uAge > 0.0) {
          vec2 c = vW.xz + (vec2(film4(vec3(vW.xz * 0.6, 2.0)), film4(vec3(vW.xz * 0.6, 8.0))) - 0.5) * 3.2;
          float d = length(c), wide = 3.0 + 6.0 * (1.0 - exp(-uAge * 0.35));
          churn = smoothstep(wide, 2.0, d) * smoothstep(0.66 - 0.22 * exp(-uAge * 0.2), 0.74, lace * 0.6 + fine * 0.4) * smoothstep(0.0, 0.3, uAge);
          churn = max(churn, smoothstep(3.3, 2.3, length(vW.xz) + (fine - 0.5) * 1.6) * smoothstep(0.4, 0.62, fine) * 0.9);
          col *= 1.0 - 0.4 * smoothstep(5.0, 2.0, length(vW.xz));
        }
        col = mix(col, vec3(0.74, 0.80, 0.84) * (0.8 + 0.4 * fine), clamp(caps * 0.8 + churn, 0.0, 0.95));
        gl_FragColor = vec4(mix(col, uHaze, 1.0 - exp(-far * 0.0011)), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  parent.add(mesh);
  // the height of the swell at a place, the same as the shader's, so that she rides on it
  const height = (x, z, t) => SWELL.reduce((h, [dx, dz, long, high]) => { const l = Math.hypot(dx, dz), k = 6.28318 / long, p = ((dx * x + dz * z) / l) * k - t * Math.sqrt(9.81 * k); return h + high * (Math.exp(Math.sin(p) - 1) * 2 - 0.93); }, 0);
  return { mesh, uniforms, height };
}

// ---- inside
// the orange suit worn for launch and landing: coarse weave, deep creases
const orange = () => worked(`
  float n = film4(vAt * 9.0), crease = ridge(vAt * 11.0 + vec3(film4(vAt * 5.0) * 2.0)), close = 1.0 - smoothstep(0.0012, 0.005, px);
  vec3 w = fract(vAt / 0.0045) - 0.5; float weave = (abs(w.x) + abs(w.y) + abs(w.z) - 0.75) * close;
  col *= (0.62 + 0.62 * n) * (1.0 + 0.3 * weave) * (0.82 + 0.3 * crease); relief = crease * crease * 0.016 + weave * 0.0012; rough_ = 0.82;`, { vertexColors: true });

// ---- the two in their seats. They are built in parts, so that they can turn their heads, reach and give a thumbs up
const step01 = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const span = (t, a, b, c, d) => step01(t, a, b) * (1 - step01(t, c, d));

function crewman(side) {
  const g = new THREE.Group(), cloth = orange(), body = new THREE.Group();
  g.add(body);
  const skin = (into, groups, step = 0.013) => { const m = new THREE.Mesh(skinOf(groups, step), cloth); m.castShadow = m.receiveShadow = true; into.add(m); return m; };
  const SUIT = 0xc25c12, DARK = 0x1c2f55, GLOVE = 0x24272d;
  const suit = (parts, fold = 1.3, k = 0.045) => ({ colour: SUIT, fold, k, parts });
  // trunk and legs
  skin(body, [
    suit([[-0.09, 1.36, 0, 0.09, 1.36, 0, 0.17, 0.17, 0.95], [-0.06, 1.1, -0.01, 0.06, 1.1, -0.01, 0.155, 0.155, 0.95], [-0.07, 0.95, 0, 0.07, 0.95, 0, 0.148, 0.148], [-0.17, 1.44, 0, -0.235, 1.45, 0, 0.115, 0.112], [0.17, 1.44, 0, 0.235, 1.45, 0, 0.115, 0.112],
      [-0.12, 0.92, 0, -0.15, 0.98, -0.42, 0.13, 0.1, 1, 22], [0.12, 0.92, 0, 0.15, 0.98, -0.42, 0.13, 0.1, 1, 22], [-0.15, 0.98, -0.42, -0.15, 0.55, -0.62, 0.1, 0.082, 1, 24], [0.15, 0.98, -0.42, 0.15, 0.55, -0.62, 0.1, 0.082, 1, 24]]),
    { colour: DARK, fold: 0.5, k: 0.01, parts: [[-0.13, 1.0, 0, 0.13, 1.0, 0, 0.155, 0.155, 0.95], [-0.15, 0.55, -0.62, -0.15, 0.52, -0.78, 0.075, 0.065], [0.15, 0.55, -0.62, 0.15, 0.52, -0.78, 0.075, 0.065]] },
  ], 0.015);
  const y = yard();
  // the life preserver round the shoulders, pockets and the sewn name patch
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.038, 16, 64), worked(`float n = film4(vAt * 40.0); col = vec3(0.012, 0.028, 0.075) * (0.7 + 0.7 * n); relief = ridge(vAt * 30.0) * 0.008; rough_ = 0.6;`));
  collar.position.set(0, 1.53, 0.02), collar.rotation.x = Math.PI / 2 - 0.18, collar.scale.set(1.15, 0.95, 1), body.add(collar);
  for (const x of [-1, 1]) y.box("dark", 0.085, 0.1, 0.02, [x * 0.2, 1.36, 0.135], [0.1, x * 0.5, 0], 0.008), y.box("strut", 0.05, 0.012, 0.012, [x * 0.2, 1.4, 0.147], [0.1, x * 0.5, 0], 0.003);
  // ---- the seat: a narrow shell behind the back, ribbed pads, small wings at the head, and the harness over the shoulders
  y.box("dark", 0.34, 0.66, 0.05, [0, 1.02, 0.3], null, 0.02);
  for (let i = 0; i < 6; i++) y.box("cloth", 0.27, 0.078, 0.035, [0, 0.79 + i * 0.092, 0.335], null, 0.015);
  for (const x of [-1, 1]) {
    y.rod("strut", [x * 0.19, 0.55, 0.3], [x * 0.19, 1.42, 0.3], 0.018, 12), y.rod("strut", [x * 0.17, 1.4, 0.3], [x * 0.235, 1.66, 0.22], 0.009, 8);
    y.box("dark", 0.028, 0.13, 0.13, [x * 0.245, 1.7, 0.13], [0, x * 0.3, x * -0.14], 0.012);
    for (const h of [0.7, 1.0, 1.3]) y.cyl("strut", 0.024, 0.024, 0.03, [x * 0.19, h, 0.31], [Math.PI / 2, 0, 0], 16);
    y.hose("dark", [[x * 0.09, 1.2, 0.34], [x * 0.13, 1.44, 0.29], [x * 0.14, 1.575, 0.15], [x * 0.11, 1.48, -0.13], [x * 0.05, 1.18, -0.19]], 0.019, 40, 6);
    y.box("strut", 0.055, 0.075, 0.025, [x * 0.11, 1.34, 0.355], [0, 0, x * -0.14], 0.008);
    y.box("dark", 0.07, 0.045, 0.34, [x * 0.33, 0.94, -0.05], null, 0.018);
  }
  y.cyl("dark", 0.022, 0.03, 0.1, [side * 0.33, 1.01, -0.2], null, 16), y.ball("strut", 0.028, [side * 0.33, 1.07, -0.2]);
  y.done(body);
  // ---- the helmet, which turns on its neck ring
  const head = new THREE.Group(), NECK = V(0, 1.6, 0.01);
  head.position.copy(NECK), body.add(head);
  const hard = new THREE.MeshPhysicalMaterial({ color: 0xd0600e, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x2a1c0c, roughness: 0.04, metalness: 0.85, clearcoat: 1, envMapIntensity: 2 });
  const white = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.45, metalness: 0.1, emissive: 0x2a2c30 });
  const dome = (r, material, phi, long, theta, wide) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, phi, long, theta, wide), material); m.position.set(0, 0.162, -0.01), m.scale.set(1, 1.03, 1.06), head.add(m); };
  dome(0.172, hard, 0, Math.PI, 0, Math.PI * 0.8), dome(0.172, hard, Math.PI, Math.PI, 0, 0.85), dome(0.172, hard, Math.PI, Math.PI, 2.05, 0.46);
  dome(0.168, glass, Math.PI, Math.PI, 0.85, 1.2);
  dome(0.1745, white, 0.35, Math.PI - 0.7, 0.62, 0.075), dome(0.1745, white, 0.35, Math.PI - 0.7, 2.0, 0.075);
  const h = yard();
  h.frame([-NECK.x, -NECK.y, -NECK.z], null, () => {
    h.ring("dark", 0.175, 0.01, [0, 1.762, 0], [0, Math.PI / 2, 0], 64), h.ring("dark", 0.179, 0.007, [0, 1.762, 0], [Math.PI / 2 - 0.55, 0, 0], 64);
    h.ring("strut", 0.15, 0.02, [0, 1.6, 0.01], [Math.PI / 2, 0, 0], 48), h.ring("dark", 0.158, 0.007, [0, 1.578, 0.01], [Math.PI / 2, 0, 0], 48);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; h.ball("strut", 0.011, [Math.sin(a) * 0.171, 1.6, 0.01 + Math.cos(a) * 0.171]); }
    for (const x of [-1, 1]) h.cyl("strut", 0.042, 0.042, 0.028, [x * 0.172, 1.755, 0.0], [0, 0, Math.PI / 2], 24), h.cyl("dark", 0.026, 0.026, 0.012, [x * 0.19, 1.755, 0.0], [0, 0, Math.PI / 2], 20);
    h.box("dark", 0.07, 0.035, 0.02, [0, 1.66, 0.175], null, 0.006);
  });
  h.done(head);
  const tag = document.createElement("canvas"), pen = tag.getContext("2d");
  tag.width = 256, tag.height = 64, (pen.fillStyle = "#15181d"), pen.fillRect(0, 0, 256, 64), (pen.fillStyle = "#e8eaec"), (pen.font = "700 38px Arial, sans-serif"), (pen.textAlign = "center"), pen.fillText(side < 0 ? "CDR" : "PLT", 128, 46);
  const map = new THREE.CanvasTexture(tag);
  map.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.019), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
  label.position.set(0, 0.115, 0.176), head.add(label);
  // ---- arms in two bones, the elbow found from where the hand shall be
  const UPPER = 0.31, FORE = 0.34, DOWN = V(0, -1, 0);
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group(), shoulder = V(s * 0.235, 1.45, 0);
    upper.position.copy(shoulder), body.add(upper, fore, hand);
    skin(upper, [suit([[0, 0, 0, 0, -UPPER, 0, 0.105, 0.083, 1, 28]], 1.3, 0.02), { colour: 0x9aa0a8, k: 0.01, parts: [[0, -0.09, 0, 0, -0.115, 0, 0.108, 0.108]] }], 0.011);
    skin(fore, [suit([[0, 0, 0, 0, -FORE + 0.06, 0, 0.084, 0.063, 1, 24]], 1.3, 0.02), { colour: 0x9aa0a8, k: 0.008, parts: [[0, -FORE + 0.085, 0, 0, -FORE + 0.05, 0, 0.07, 0.07]] }], 0.01);
    // the glove: a half closed fist, the thumb on top
    const glove = [[0, 0, 0.02, 0, 0, -0.05, 0.047, 0.05], [s * 0.004, 0.036, -0.01, s * 0.002, 0.125, -0.022, 0.026, 0.019]];
    for (let i = 0; i < 4; i++) { const h0 = 0.033 - i * 0.022; glove.push([0, h0, -0.055, -s * 0.012, h0, -0.092, 0.016, 0.0145], [-s * 0.012, h0, -0.092, -s * 0.045, h0 - 0.002, -0.07, 0.0145, 0.0135]); }
    skin(hand, [{ colour: GLOVE, fold: 0.35, k: 0.012, parts: glove }], 0.0065);
    const rest = V(s * 0.33, s === side ? 1.08 : 1.03, -0.22), pole = V(s, -0.6, 0.35).normalize();
    const reach = (target, lifted = 0) => {
      const way = target.clone().sub(shoulder), far = Math.min(UPPER + FORE - 0.01, Math.max(0.12, way.length()));
      way.normalize();
      const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far), out = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
      const low = pole.clone().lerp(V(s * 0.15, -1, 0.25), lifted), bend = low.addScaledVector(way, -low.dot(way)).normalize();
      const elbow = shoulder.clone().addScaledVector(way, along).addScaledVector(bend, out), wrist = shoulder.clone().addScaledVector(way, far);
      upper.quaternion.setFromUnitVectors(DOWN, elbow.clone().sub(shoulder).normalize());
      fore.position.copy(elbow), fore.quaternion.setFromUnitVectors(DOWN, wrist.clone().sub(elbow).normalize());
      hand.position.copy(wrist);
    };
    reach(rest);
    return { s, rest, reach, hand };
  });
  // ---- what they do, by the clock of the film
  g.userData.live = (t, now) => {
    const me = side < 0 ? 0 : 1.1; // (not both at the same instant)
    const press = span(t, 16.5, 18.5, 22, 25); // the weight of six of oneself
    const glance = span(t, 14.4 + me, 15.2 + me, 16.2 + me, 17 + me) * 0.85 + span(t, 27.2 + me * 0.4, 28.2 + me * 0.4, 31.4, 32.6) * 1.05;
    head.rotation.set(press * 0.16 + Math.sin(now * 0.8 + me) * 0.025 * (1 - press) + span(t, 29.4 + me * 0.3, 29.7 + me * 0.3, 29.8 + me * 0.3, 30.2 + me * 0.3) * -0.2, side * glance + Math.sin(now * 0.37 + me * 3) * 0.09 * (1 - press), 0, "YXZ");
    head.position.set(NECK.x, NECK.y - press * 0.022, NECK.z + press * 0.028);
    body.position.set(0, -press * 0.03 + Math.sin(now * 1.5 + me) * 0.004, press * 0.012);
    for (const arm of arms) {
      const { s, rest, reach, hand } = arm, inner = s !== side, aim = rest.clone();
      aim.y -= press * 0.06, aim.z += press * 0.04;
      // one of them sets two switches before it gets rough
      if (side > 0 && inner) { const k = span(t, 12.2, 13.1, 14, 15); aim.lerp(V(s * 0.19, 1.82 + Math.sin(Math.max(0, t - 13.1) * 14) * 0.018 * k, -0.42), k); }
      // and when the radio comes back: thumbs up
      const up = inner ? span(t, 28 + me * 0.35, 28.9 + me * 0.35, 31.4, 32.4) : 0;
      aim.lerp(V(s * 0.19, 1.84 + Math.sin(now * 5) * 0.008, -0.2), up);
      reach(aim, up);
      hand.rotation.set(0.1 * (1 - up), s * 0.15 * (1 - up), 0);
    }
  };
  g.userData.live(11.6, 0);
  return g;
}

// ---- the three great parachutes: rings of sails with slits between them, scalloped seams, cloth that the light goes through
const LAID = `
  uniform mat4 uStart; uniform vec2 uTo; uniform float uAge, uR, uLow, uSpan, uTime, uSeed;
  void swell(vec2 q, out float h, out vec2 slope) { h = 0.0; slope = vec2(0.0); ${WAVES} }
  // the cloth lying on the water: the crown in the middle, the hem outermost, folded over and crumpled, air caught under it for a while
  vec3 lying(float u, float v) {
    float turn = u / 48.0 * 6.28318, s = v * uR * 1.1, fold = film4(vec3(cos(turn) * 2.2, sin(turn) * 2.2, uSeed));
    vec2 q = vec2(cos(turn), sin(turn)) * s * (0.45 + 0.95 * fold + 0.14 * sin(turn * 7.0 + uSeed) * v);
    q.y *= 0.72;
    q += (vec2(film4(vec3(q * 0.13, uSeed)), film4(vec3(q * 0.13, uSeed + 9.0))) - 0.5) * 6.0;
    vec2 at = uTo + q - vec2(0.0, 0.22 * max(uAge - 4.0, 0.0));
    float h; vec2 sl; swell(at, h, sl);
    float wet = smoothstep(4.0, 15.0, uAge);
    float air = max(film4(vec3(q * 0.17, uSeed + 3.0 + uAge * 0.12)) - 0.45, 0.0) * 9.0 * exp(-max(uAge - 3.0, 0.0) * 0.16) * (1.0 - 0.6 * v);
    float wrinkle = (film4(vec3(q * 0.6, uSeed + 1.0)) - 0.5) * 1.1;
    return vec3(at.x, h + 0.34 + air + wrinkle * (1.0 - 0.6 * wet) - wet * film4(vec3(q * 0.22, uSeed + 5.0)) * 0.75, at.y);
  }
  // on the way down: what hangs lowest arrives first, and the air rushing out makes the cloth heave
  vec3 falling(vec3 from, vec3 to, float u, float v, out float p) {
    float first = clamp((from.y - uLow) / uSpan, 0.0, 1.0);
    p = clamp((uAge - first * 1.6) / 3.6, 0.0, 1.0);
    vec3 at = mix(from, to, p * p * (3.0 - 2.0 * p));
    at.y = mix(from.y, to.y, p * p);
    float heave = sin(p * 3.14159);
    float turn = u / 48.0 * 6.28318; vec2 round_ = vec2(cos(turn), sin(turn)) * 1.3;
    at.y += heave * (film4(vec3(round_ + uSeed, v * 1.6 + uAge * 0.55)) - 0.5) * 7.0;
    at.xz += heave * (vec2(film4(vec3(round_ + uSeed + 4.0, v * 1.4 + uAge * 0.5)), film4(vec3(round_ + uSeed + 8.0, v * 1.4 + uAge * 0.5))) - 0.5) * 7.0;
    return at;
  }`;

// Perseverance carried words in the pattern of its parachute: DARE MIGHTY THINGS, seven bits a letter, and round the
// outermost ring where the laboratory that built it stands (34°11'58" N 118°10'31" W)
const HIDDEN = (() => {
  const word = (letters) => [...letters.padEnd(8, "~")].map((l) => "000" + (l === "~" ? 127 : l.charCodeAt(0) - 64).toString(2).padStart(7, "0")).join("");
  const rings = [word("DARE"), word("MIGHTY"), word("THINGS"), [34, 11, 58, 14, 118, 10, 31, 23].map((n) => "000" + n.toString(2).padStart(7, "0")).join("")];
  const c = typeof document !== "undefined" ? document.createElement("canvas") : null, g = c?.getContext("2d");
  if (c) (c.width = 80), (c.height = 4);
  if (g) rings.forEach((ring, j) => [...ring].forEach((bit, i) => ((g.fillStyle = bit === "1" ? "#fff" : "#000"), g.fillRect(i, j, 1, 1))));
  return () => { const map = new THREE.CanvasTexture(c); map.magFilter = map.minFilter = THREE.NearestFilter, (map.generateMipmaps = false), (map.flipY = false); return map; };
})();

export function parachute(wide, high, time, seed = 0, mars = false) {
  const g = new THREE.Group(), r = wide / 2, GORES = 48, round = GORES * 8, up = 110, VENT = 0.07, FLAT = 0.6, at = [], uv = [], index = [];
  const point = (u, v) => {
    const a = v * 1.6, gore = (u * GORES) % 1, bulge = Math.sin(gore * Math.PI), ring = (v * 9) % 1;
    // every gore swells between its two seams, every ring of sails a little on its own
    const out = r * Math.sin(a) * (1 + bulge * (0.02 + 0.055 * v * v) + Math.sin(ring * Math.PI) * 0.009 * v);
    const drop = v > 0.93 ? -bulge * ((v - 0.93) / 0.07) * 0.028 * r : 0; // the hem hangs between the lines
    return [Math.cos(u * 6.28318) * out, high + r * FLAT * Math.cos(a) + bulge * 0.012 * r - drop, Math.sin(u * 6.28318) * out];
  };
  for (let j = 0; j <= up; j++) for (let i = 0; i <= round; i++) {
    const v = VENT + (1 - VENT) * (j / up), u = i / round;
    at.push(...point(u, v)), uv.push(u * GORES, v);
    if (i < round && j < up) { const k = j * (round + 1) + i; index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), cloth.setAttribute("aCloth", new THREE.Float32BufferAttribute(uv, 2)), cloth.setIndex(index), cloth.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide });
  const open = { value: 1 };
  const sew = (material, laid) => {
  material.onBeforeCompile = (s) => {
    s.uniforms.uOpen = open, s.uniforms.uTime = time, mars && (s.uniforms.uCode = { value: HIDDEN() }), s.uniforms.uSeed = { value: seed * 2.1 }, s.uniforms.uNoise = { value: filmNoise() };
    if (laid) Object.assign(s.uniforms, laid);
    s.vertexShader = `attribute vec2 aCloth; varying vec2 vCloth; uniform float uOpen;\n${laid ? FILM + LAID : "uniform float uTime, uSeed;"}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
${laid ? `      vCloth = aCloth; float p_; vec3 from_ = (uStart * vec4(position, 1.0)).xyz;
      transformed = falling(from_, lying(aCloth.x, aCloth.y), aCloth.x, aCloth.y, p_);
      { float q_; float du = 0.35, dv = aCloth.y > 0.5 ? -0.012 : 0.012;
        vec3 a_ = falling((uStart * vec4(position, 1.0)).xyz, lying(aCloth.x + du, aCloth.y), aCloth.x + du, aCloth.y, q_) - transformed, b_ = falling((uStart * vec4(position, 1.0)).xyz, lying(aCloth.x, aCloth.y + dv), aCloth.x, aCloth.y + dv, q_) - transformed;
        vec3 up_ = normalize(cross(a_, b_) * sign(dv) + vec3(0.0, 1e-4, 0.0)); if (up_.y < 0.0) up_ = -up_;
        vNormal = normalize((viewMatrix * vec4(up_, 0.0)).xyz); }` : `      vCloth = aCloth;
      transformed.xz *= mix(1.0, mix(0.2, 1.0, uOpen), smoothstep(0.3, 1.0, aCloth.y));
      // the wind runs round the hem and shakes it
      { float w = aCloth.y * aCloth.y * aCloth.y, a = aCloth.x / 48.0 * 6.28318;
        float f = sin(a * 5.0 + uTime * 5.3 + uSeed) * 0.55 + sin(a * 11.0 - uTime * 8.1 + uSeed * 2.0) * 0.3 + sin(a * 23.0 + uTime * 13.0 + aCloth.y * 30.0) * 0.15;
        transformed += normalize(vec3(position.x, 0.0, position.z)) * f * w * 0.55; transformed.y += sin(a * 3.0 - uTime * 3.7 + uSeed) * w * 0.3; }`}`);
    s.fragmentShader = `varying vec2 vCloth; uniform float uTime; ${mars ? "uniform sampler2D uCode;" : ""} ${FILM}\n` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float u = vCloth.x, v = vCloth.y, gore = floor(u), across = fract(u), ring = fract(v * 9.0), no = floor(v * 9.0);
        float px = fwidth(u) + 1e-4, py = fwidth(v * 9.0) + 1e-4;
        // the slits between the rings of sails, one broad gap in the middle, the hole on top
        ${mars ? "if (abs(v - 0.62) < 0.05 && abs(across - 0.5) < 0.488) discard;" : "if (no >= 4.0 && no <= 6.0 && ring > 0.92 - 0.03 * sin(across * 3.14159) && abs(across - 0.5) < 0.47) discard;"}
        if (abs(v - 0.62) < 0.022 && abs(across - 0.5) < 0.485) discard;
        ${mars ? `float band = v < 0.24 ? 0.0 : v < 0.4 ? 1.0 : v < 0.57 ? 2.0 : 3.0;
        float orange = v < 0.1 ? 1.0 : texture2D(uCode, vec2((floor(u * 80.0 / ${GORES}.0) + 0.5) / 80.0, (band + 0.5) / 4.0)).r;` : "float orange = v < 0.2 ? 1.0 : mod(gore, 8.0) < 2.0 ? 1.0 : v > 0.88 && mod(gore, 8.0) >= 4.0 && mod(gore, 8.0) < 6.0 ? 1.0 : 0.0;"}
        vec3 tone = mix(vec3(0.66, 0.65, 0.61), vec3(0.66, 0.13, 0.02), orange);
        float seam = max(1.0 - smoothstep(0.03, 0.03 + px, min(across, 1.0 - across)), (1.0 - smoothstep(0.02, 0.02 + py, min(ring, 1.0 - ring))) * 0.45);
        float crumple = film4(vec3(u * 2.3, v * 26.0 - across * 5.0, uTime * 0.5)), weave = film4(vec3(u * 14.0, v * 140.0, 3.0));
        diffuseColor.rgb = tone * (0.9 + 0.18 * crumple) * (0.96 + 0.08 * weave) * (1.0 - 0.18 * seam) * (0.9 + 0.1 * sin(across * 3.14159));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // the Sun shines through the thin cloth, the seams stay dark
        totalEmissiveRadiance += diffuseColor.rgb * (${laid ? "0.04" : "gl_FrontFacing ? 0.05 : 0.22"}) * (1.0 - 0.6 * seam);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float bump = film4(vec3(vCloth.x * 2.3, vCloth.y * 26.0 - fract(vCloth.x) * 5.0, uTime * 0.5)) * 0.14; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(bump) * a + dFdy(bump) * b)); }`);
  };
  material.customProgramCacheKey = () => (mars ? "mars-chute" : laid ? "orion-chute-laid" : "orion-chute");
  };
  sew(material);
  const canopy = new THREE.Mesh(cloth, material);
  canopy.frustumCulled = false;
  g.add(canopy);
  // the lines: from the hem, and from the lower edge of the broad gap, gathered into four risers above her
  const lines = [], deep = [], meet = high * 0.16, knot = (i) => { const a = (Math.floor(((i + 0.5) / GORES) * 4) / 4) * 6.28318 + 0.785; return [Math.cos(a) * 0.7, meet, Math.sin(a) * 0.7]; };
  for (let i = 0; i < GORES; i++) {
    const hem = point(i / GORES, 1), inner = point(i / GORES, 0.64);
    lines.push(...knot(i), ...hem), deep.push(0, 1);
    if (i % 3 === 0) lines.push(...hem, ...inner), deep.push(1, 0.64);
    if (i % 4 === 0) lines.push(...point(i / GORES, VENT), ...point(((i + GORES / 2) % GORES) / GORES, VENT)), deep.push(0, 0);
  }
  const cords = new THREE.LineBasicMaterial({ color: 0x9d978a, transparent: true, opacity: wide < 10 ? 0.22 : 0.75 });
  cords.onBeforeCompile = (s) => {
    s.uniforms.uOpen = open;
    s.vertexShader = "attribute float aV; uniform float uOpen;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.xz *= mix(1.0, mix(0.2, 1.0, uOpen), smoothstep(0.3, 1.0, aV));");
  };
  cords.customProgramCacheKey = () => "orion-cords";
  const rigging = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)).setAttribute("aV", new THREE.Float32BufferAttribute(deep, 1)), cords);
  rigging.frustumCulled = false;
  g.add(rigging), (g.userData.open = open);
  const strap = new THREE.MeshStandardMaterial({ color: 0xb9ad8a, roughness: 0.9 });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * 6.28318 + 0.785, top = V(Math.cos(a) * 0.7, meet, Math.sin(a) * 0.7), m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, top.length(), 8), strap);
    m.position.copy(top).multiplyScalar(0.5), m.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().normalize()), g.add(m);
  }
  // the same canopy once its lines are let go: it starts just where it hung and comes to lie on the sea
  g.userData.lay = () => {
    const uniforms = { uStart: { value: new THREE.Matrix4() }, uTo: { value: new THREE.Vector2() }, uAge: { value: 0 }, uR: { value: r }, uLow: { value: 0 }, uSpan: { value: high } };
    const all = new THREE.Group(), wet = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
    sew(wet, uniforms);
    const sheet = new THREE.Mesh(cloth, wet);
    const slack = [], where = [];
    for (let i = 0; i < GORES; i += 2) {
      const hem = point(i / GORES, 1), tie = knot(i);
      for (let n = 0; n < 24; n++) for (const k of [n / 24, (n + 1) / 24]) slack.push(...tie.map((x, c) => x + (hem[c] - x) * k)), where.push(i, k);
    }
    const loose = new THREE.LineBasicMaterial({ color: 0xb4ac9a, transparent: true, opacity: 0.45 });
    loose.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, { uTime: time, uSeed: { value: seed * 2.1 }, uNoise: { value: filmNoise() } });
      s.vertexShader = `attribute vec2 aLine; ${FILM}${LAID}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        { float u = aLine.x, k = aLine.y, p_; vec3 from_ = (uStart * vec4(position, 1.0)).xyz, edge = lying(u, 1.0);
          vec2 tie = uTo * 0.3 + vec2(sin(u), cos(u)) * 1.5;
          vec2 at = mix(tie, edge.xz, k) + (vec2(film4(vec3(u, k * 3.0, uSeed)), film4(vec3(u, k * 3.0, uSeed + 7.0))) - 0.5) * 9.0 * sin(k * 3.14159);
          float h; vec2 sl; swell(at, h, sl);
          transformed = falling(from_, vec3(at.x, mix(h + 0.1, edge.y, k * k * k), at.y), u, k, p_); }`);
    };
    loose.customProgramCacheKey = () => "orion-slack";
    const cords = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(slack, 3)).setAttribute("aLine", new THREE.Float32BufferAttribute(where, 2)), loose);
    sheet.frustumCulled = cords.frustumCulled = false;
    all.add(sheet, cords), (all.userData.uniforms = uniforms);
    return all;
  };
  return g;
}

// ---- the splash: thousands of drops thrown up and falling back, fine mist among them
export function splash(count = 5000) {
  const random = rand(48), at = new Float32Array(count * 3), how = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = random() * 6.28318, crown = random() < 0.7, out = crown ? 1.5 + random() * 6 : random() * 2.5, lift = crown ? 3 + random() ** 2 * 9 : 7 + random() ** 2 * 11;
    at.set([Math.cos(a) * out, lift, Math.sin(a) * out], i * 3), how.set([random() * random() * 0.35, random(), crown ? 1 : 0], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3)), g.setAttribute("aHow", new THREE.BufferAttribute(how, 3));
  const uniforms = { uAge: { value: -1 }, uScale: { value: 800 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aHow; uniform float uAge, uScale; varying float vA, vMist;
      void main() {
        float age = uAge - aHow.x, slow = 1.0 / (1.0 + age * (0.25 + 0.5 * aHow.y));
        vec3 p = vec3(cos(atan(position.z, position.x)) * (2.4 + length(position.xz) * age * slow), position.y * age * slow - 4.9 * age * age * 0.8, sin(atan(position.z, position.x)) * (2.4 + length(position.xz) * age * slow));
        vMist = step(0.93, aHow.y);
        vA = (age > 0.0 && p.y > -0.3 ? 1.0 : 0.0) * (1.0 - smoothstep(1.2, 3.4, age)) * mix(0.85, 0.16, vMist);
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
        gl_PointSize = vA > 0.0 ? max(1.0, mix(0.06 + 0.16 * aHow.y * aHow.y, 1.3 + age * 0.8, vMist) * uScale / -v.z) : 0.0;
      }`,
    fragmentShader: `varying float vA, vMist;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vA <= 0.0) discard;
        gl_FragColor = vec4(vec3(0.83, 0.88, 0.93), vA * mix(1.0 - d * d * 0.6, (1.0 - d) * (1.0 - d), vMist));
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false, points.renderOrder = 3;
  return { points, uniforms };
}

// ---- the small things of a cockpit: placards, breakers, vents, cameras, cable looms, an extinguisher, check lists, the hatch overhead
function fittings(cabin, y, mesh) {
  const random = rand(83);
  const placard = (words, w, h, at, turn, ground = "#d9d4c4", ink = "#14161a") => {
    const c = document.createElement("canvas");
    c.width = 512, c.height = Math.round((512 * h) / w);
    const g = c.getContext("2d");
    g.fillStyle = ground, g.fillRect(0, 0, c.width, c.height), (g.strokeStyle = ink), (g.lineWidth = 8), g.strokeRect(8, 8, c.width - 16, c.height - 16);
    g.fillStyle = ink, g.textAlign = "center", g.textBaseline = "middle";
    words.forEach((word, i) => { g.font = `700 ${Math.min(c.height / (words.length + 0.8), 460 / (word.length * 0.6))}px Arial, sans-serif`, g.fillText(word, 256, (c.height * (i + 0.75)) / (words.length + 0.5)); });
    for (let i = 0; i < 260; i++) (g.fillStyle = `rgba(40,34,24,${random() * 0.16})`), g.fillRect(random() * c.width, random() * c.height, 1 + random() * 14, 1 + random() * 2);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace, map.anisotropy = 8;
    mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.1 }), at, turn);
  };
  const red = new THREE.MeshPhysicalMaterial({ color: 0x9a0d08, roughness: 0.32, clearcoat: 1 });
  placard(["FENSTER 3", "NICHT BERÜHREN"], 0.3, 0.07, [0, -0.6, -1.03], null);
  placard(["NOTFALL: LUKE"], 0.24, 0.045, [0, 0.665, -1.1], null, "#e8b820");
  placard(["O2 VENTIL"], 0.13, 0.035, [-0.62, 0.5, -1.06], [0, 0.25, 0]), placard(["KABINE DRUCK"], 0.15, 0.035, [0.62, 0.5, -1.06], [0, -0.25, 0]);
  placard(["FEUER"], 0.09, 0.035, [0.93, -0.34, -1.04], null, "#b01810", "#f4efe2");
  // the console between the seats, with its keys, knobs and the hand controller
  y.frame([0, -0.93, -0.92], [-0.5, 0, 0], () => {
    y.box("dark", 0.3, 0.42, 0.09, [0, 0, -0.05], null, 0.03);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) y.box(j === 3 && i === 0 ? "rail" : "strut", 0.042, 0.034, 0.02, [-0.082 + i * 0.055, 0.14 - j * 0.047, 0.0], null, 0.007);
    for (const x of [-0.09, 0, 0.09]) y.cyl("strut", 0.027, 0.031, 0.035, [x, -0.075, 0.01], [Math.PI / 2, 0, 0], 24), y.cyl("dark", 0.018, 0.018, 0.012, [x, -0.075, 0.033], [Math.PI / 2, 0, 0], 20), y.box("strut", 0.004, 0.018, 0.004, [x, -0.066, 0.04], null, 0.001);
    for (const x of [-0.14, 0.14]) y.rod("strut", [x, -0.19, 0], [x, 0.19, 0], 0.012, 10);
    y.cyl("dark", 0.02, 0.034, 0.09, [0, -0.15, 0.04], [0.5, 0, 0], 20), y.ball("dark", 0.03, [0, -0.115, 0.085], [1, 1.25, 1]);
  });
  // rows of breakers with little collars, under the side panels
  for (const s of [-1, 1]) y.frame([s * 0.7, -0.52, -1.04], [0, -s * 0.3, 0], () => {
    y.box("dark", 0.36, 0.22, 0.05, [0, 0, -0.03], null, 0.012);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) y.cyl("strut", 0.014, 0.014, 0.008, [-0.14 + i * 0.047, 0.065 - j * 0.065, 0], [Math.PI / 2, 0, 0], 14), y.cyl(j === 1 && i % 3 === 0 ? "rail" : "dark", 0.008, 0.008, 0.02 + random() * 0.012, [-0.14 + i * 0.047, 0.065 - j * 0.065, 0.01], [Math.PI / 2, 0, 0], 10);
  });
  // vents with their slats, and two cameras looking back at the crew
  for (const s of [-1, 1]) {
    y.frame([s * 0.78, 0.9, -1.08], [0, -s * 0.35, 0], () => { y.box("strut", 0.2, 0.26, 0.03, [0, 0, -0.01], null, 0.01); for (let i = 0; i < 8; i++) y.box("dark", 0.16, 0.016, 0.02, [0, -0.1 + i * 0.029, 0.01], [0.5, 0, 0], 0.003); });
    y.frame([s * 0.54, 0.66, -1.02], [0.2, -s * 0.3, 0], () => { y.box("dark", 0.09, 0.075, 0.07, [0, 0, 0], null, 0.015), y.cyl("strut", 0.029, 0.029, 0.03, [0, 0, 0.045], [Math.PI / 2, 0, 0], 24), y.cyl("dark", 0.019, 0.019, 0.012, [0, 0, 0.065], [Math.PI / 2, 0, 0], 20), y.ball("lamp", 0.005, [0.032, 0.026, 0.038]); });
  }
  // the extinguisher in its clamps
  mesh(new THREE.CapsuleGeometry(0.055, 0.26, 8, 24), red, [0.93, -0.55, -0.99]);
  for (const h of [-0.66, -0.44]) y.ring("strut", 0.058, 0.009, [0.93, h, -0.99], [Math.PI / 2, 0, 0], 28);
  y.cyl("strut", 0.018, 0.022, 0.05, [0.93, -0.36, -0.99], null, 16), y.hose("dark", [[0.93, -0.36, -0.99], [0.99, -0.39, -0.95], [0.99, -0.52, -0.93]], 0.008, 16, 8);
  // check lists strapped to the wall, their pages fanned
  for (const [x, h, lean] of [[-0.92, -0.45, 0.09], [-0.9, 0.62, -0.05]]) y.frame([x, h, -1.04], [0, 0.3, lean], () => {
    for (let i = 0; i < 6; i++) y.box(i === 5 ? "cloth" : "hull", 0.15, 0.2, 0.004, [i * 0.001, -i * 0.0015, i * 0.0055], [0, 0, random() * 0.03], 0.001);
    y.box("dark", 0.17, 0.02, 0.012, [0, 0.03, 0.038], null, 0.003);
    for (let i = 0; i < 4; i++) y.ring("strut", 0.011, 0.003, [-0.054 + i * 0.036, 0.104, 0.018], [0, Math.PI / 2, 0], 14);
  });
  // looms of cable along the corners, held by clamps
  for (const s of [-1, 1]) for (let n = 0; n < 5; n++) {
    const x = s * (1.02 + n * 0.022);
    y.hose(n === 2 ? "rail" : n === 4 ? "foil" : "dark", [[x, -1.3, -0.95], [x + s * random() * 0.04, -0.45, -1.02], [x - s * random() * 0.04, 0.4, -1.01], [x + s * 0.03, 1.3, -0.9]], 0.009 + random() * 0.005, 40, 7);
  }
  for (const s of [-1, 1]) for (const h of [-0.9, -0.2, 0.5, 1.1]) y.box("strut", 0.15, 0.03, 0.035, [s * 1.064, h, -0.985], null, 0.006);
  // the round hatch overhead, through which they climbed in
  y.frame([0, 1.55, -0.45], [Math.PI / 2 - 0.25, 0, 0], () => {
    y.ring("strut", 0.42, 0.04, [0, 0, 0.03], null, 72), y.ring("dark", 0.36, 0.018, [0, 0, 0.045], null, 64), y.cyl("hull", 0.34, 0.34, 0.04, [0, 0, 0], [Math.PI / 2, 0, 0], 64);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; y.box("strut", 0.07, 0.045, 0.035, [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06], [0, 0, a], 0.008); }
    y.ring("rail", 0.12, 0.014, [0, 0, 0.09], null, 40);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832; y.rod("strut", [0, 0, 0.06], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.09], 0.012, 10); }
  });
  // rivets round the window wall
  for (let i = 0; i < 60; i++) { const k = i / 60, x = k < 0.5 ? -0.5 + k * 2 : 1.5 - k * 2; y.cyl("strut", 0.007, 0.007, 0.01, [x, k < 0.5 ? 0.645 : -0.655, -1.115], [Math.PI / 2, 0, 0], 8); }
  // a little knitted moon on a string: when it hangs straight, they weigh something again
  const doll = new THREE.Group(), knit = worked(`float n = film4(vAt * 90.0); col = vec3(0.55, 0.54, 0.50) * (0.6 + 0.8 * n); relief = ridge(vAt * 140.0) * 0.004; rough_ = 0.95;`);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.2, 6).translate(0, -0.1, 0), new THREE.MeshStandardMaterial({ color: 0xc9b98a, roughness: 0.8 }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.036, 32, 20), knit), cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 24, 12, 0, 6.2832, 0, 1.2), red);
  moon.position.y = -0.232, cap.position.y = -0.214;
  doll.add(thread, moon, cap);
  for (const x of [-0.012, 0.012]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x08080a })); eye.position.set(x, -0.232, 0.035), doll.add(eye); }
  doll.position.set(0.17, 0.66, -0.93), doll.scale.setScalar(1.35), cabin.add(doll);
  return doll;
}

// the cockpit. The wall with the window stands at z = -1.3 (the window 0.72 wide, 1.04 high, round the middle).
export function cockpit(cabin, { screen, boards, renderer }) {
  const y = yard(), random = rand(41), white = aluminium(), black = surface("dark");
  const mesh = (geometry, material, at, turn, into = cabin) => { const m = new THREE.Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); into.add(m); return m; };
  const round = (path, w, h, r, cx = 0, cy = 0) => { path.moveTo(cx - w + r, cy - h), path.lineTo(cx + w - r, cy - h), path.quadraticCurveTo(cx + w, cy - h, cx + w, cy - h + r), path.lineTo(cx + w, cy + h - r), path.quadraticCurveTo(cx + w, cy + h, cx + w - r, cy + h), path.lineTo(cx - w + r, cy + h), path.quadraticCurveTo(cx - w, cy + h, cx - w, cy + h - r), path.lineTo(cx - w, cy - h + r), path.quadraticCurveTo(cx - w, cy - h, cx - w + r, cy - h); };
  const slab = (w, h, r, depth, hole, material, at, turn, bevel = 0.012) => {
    const s = new THREE.Shape();
    round(s, w / 2, h / 2, r);
    if (hole) { const p = new THREE.Path(); round(p, hole[0] / 2, hole[1] / 2, hole[2]); s.holes.push(p); }
    return mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 24 }), material, at, turn);
  };
  // the screws of a panel
  const screws = (w, h, x, yy, z) => { for (const a of [-1, 1]) for (const b of [-1, 1]) y.cyl("strut", 0.012, 0.012, 0.012, [x + a * (w / 2 - 0.035), yy + b * (h / 2 - 0.035), z], [Math.PI / 2, 0, 0], 10); };
  // ---- the front wall: a dark frame behind, raised panels before it
  slab(2.7, 3.4, 0.1, 0.08, [0.72, 1.04, 0.15], black, [0, 0, -1.32]);
  slab(1.02, 1.34, 0.24, 0.1, [0.74, 1.06, 0.16], white, [0, 0, -1.22]);
  slab(0.86, 1.18, 0.2, 0.05, [0.72, 1.04, 0.15], surface("strut"), [0, 0, -1.12], null, 0.02);
  slab(0.75, 1.07, 0.165, 0.012, [0.7, 1.02, 0.145], black, [0, 0, -1.055], null, 0.006);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832, x = Math.cos(a), k = Math.sin(a); y.cyl("strut", 0.012, 0.012, 0.025, [Math.sign(x) * Math.min(Math.abs(x) * 0.55, 0.395), Math.sign(k) * Math.min(Math.abs(k) * 0.8, 0.555), -1.045], [Math.PI / 2, 0, 0], 10); }
  for (const [x, yy, w, h] of [[-0.86, 0.42, 0.56, 0.44], [0.86, 0.42, 0.56, 0.44], [-0.86, -0.1, 0.56, 0.52], [0.86, -0.1, 0.56, 0.52], [-0.86, -0.66, 0.56, 0.52], [0.86, -0.66, 0.56, 0.52], [-0.33, -0.94, 0.6, 0.4], [0.33, -0.94, 0.6, 0.4], [-0.86, 1.24, 0.56, 0.4], [0.86, 1.24, 0.56, 0.4], [0, 1.42, 1.1, 0.36]]) slab(w - 0.04, h - 0.04, 0.03, 0.04, null, white, [x, yy, -1.21]), screws(w, h, x, yy, -1.155);
  // ---- the three glass screens over the window, hooded
  y.frame([0, 0.9, -1.0], [0.22, 0, 0], () => {
    y.box("dark", 1.26, 0.42, 0.12, [0, 0, -0.07], null, 0.035);
    for (const [i, x] of [-0.4, 0, 0.4].entries()) {
      y.box("strut", 0.392, 0.33, 0.03, [x, 0, -0.002], null, 0.01);
      for (let k = 0; k < 5; k++) y.box("dark", 0.045, 0.028, 0.03, [x - 0.15 + k * 0.075, -0.192, 0.012], null, 0.006);
    }
    y.box("dark", 1.3, 0.035, 0.11, [0, 0.215, 0.0], null, 0.012);
  });
  const lit = new THREE.Group();
  lit.position.set(0, 0.9, -1.0), lit.rotation.x = 0.22, cabin.add(lit);
  for (const [i, x] of [-0.4, 0, 0.4].entries()) {
    const face = new THREE.PlaneGeometry(0.37, 0.29), uv = face.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 3);
    mesh(face, screen, [x, 0, 0.016], null, lit);
  }
  // ---- switch panels beside the window and under it
  for (const [x, yy, w, h, k, ty] of [[-0.68, -0.02, 0.34, 0.66, 0, 0.3], [0.68, -0.02, 0.34, 0.66, 1, -0.3], [0, -0.82, 0.8, 0.3, 2, 0]]) {
    y.frame([x, yy, -1.06], [0, ty, 0], () => y.box("dark", w + 0.05, h + 0.05, 0.08, [0, 0, -0.045], null, 0.025));
    const face = new THREE.Group();
    face.position.set(x, yy, -1.06), face.rotation.y = ty, cabin.add(face);
    mesh(new THREE.PlaneGeometry(w, h), boards[k], [0, 0, 0.001], null, face);
    // guards and toggles that stand out of the panel
    y.frame([x, yy, -1.06], [0, ty, 0], () => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(h / 0.1); j++) if (random() < 0.45) {
        const u = -w / 2 + 0.05 + i * ((w - 0.1) / 3), v = -h / 2 + 0.06 + j * 0.1;
        y.cyl("strut", 0.013, 0.013, 0.012, [u, v, 0.008], [Math.PI / 2, 0, 0], 12), y.rod("strut", [u, v, 0.008], [u, v + (random() < 0.5 ? 0.025 : -0.025), 0.045], 0.0055, 8);
      }
      for (const s of [-1, 1]) y.grip([s * (w / 2 + 0.01), -h / 2 + 0.05, 0], [s * (w / 2 + 0.01), h / 2 - 0.05, 0], [0, 0, 0.6]);
    });
  }
  // ---- round the sides, over head, under foot and behind: the inside of a cone, full of bags, pipes and rails
  const wall = (at, turn, wide, high, fill) => y.frame(at, turn, () => {
    y.box("dark", wide, high, 0.06, [0, 0, -0.05], null, 0.02);
    for (let x = -wide / 2; x <= wide / 2 + 0.01; x += wide / 3) y.box("strut", 0.05, high, 0.05, [x, 0, 0], null, 0.012);
    for (let h = -high / 2; h <= high / 2 + 0.01; h += high / 4) y.box("strut", wide, 0.05, 0.05, [0, h, 0.002], null, 0.012);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) fill((i - 1) * (wide / 3), (j - 1.5) * (high / 4), wide / 3 - 0.09, high / 4 - 0.09, random());
  });
  const stuff = (x, h, w, t, k) => {
    if (k < 0.34) {
      // a soft bag, strapped down
      y.box("cloth", w, t, 0.14 + k * 0.2, [x, h, 0.07], [0, 0, (random() - 0.5) * 0.05], 0.05);
      for (const s of [-1, 1]) y.box("dark", 0.04, t + 0.04, 0.012, [x + s * w * 0.26, h, 0.15 + k * 0.1], null, 0.003), y.box("strut", 0.055, 0.04, 0.02, [x + s * w * 0.26, h + t * 0.2, 0.16 + k * 0.1], null, 0.006);
    } else if (k < 0.62) {
      // a box with latches and a label
      y.box("hull", w, t, 0.1, [x, h, 0.04], null, 0.012), y.box("dark", w * 0.4, 0.03, 0.01, [x, h + t * 0.28, 0.095], null, 0.002);
      for (const s of [-1, 1]) y.box("strut", 0.035, 0.07, 0.03, [x + s * w * 0.33, h - t * 0.2, 0.1], null, 0.008);
    } else if (k < 0.82) {
      // pipes and cables
      for (let n = 0; n < 4; n++) y.hose(n === 1 ? "rail" : n === 2 ? "foil" : "dark", [[x - w / 2, h - t * 0.3 + n * t * 0.2, 0.03], [x - w * 0.15, h - t * 0.3 + n * t * 0.2 + (random() - 0.5) * 0.08, 0.09], [x + w * 0.2, h + (random() - 0.5) * t * 0.7, 0.08], [x + w / 2, h - t * 0.3 + n * t * 0.2, 0.03]], 0.014 + random() * 0.012, 20, 8);
    } else {
      // a box of electronics with its cooling fins and a small green lamp
      y.box("dark", w * 0.9, t * 0.8, 0.09, [x, h, 0.04], null, 0.015);
      for (let n = -3; n <= 3; n++) y.box("strut", 0.012, t * 0.6, 0.03, [x + n * w * 0.1, h, 0.1], null, 0.003);
      y.grip([x - w * 0.3, h + t * 0.44, 0], [x + w * 0.3, h + t * 0.44, 0], [0, 0, 1]);
    }
  };
  for (const s of [-1, 1]) wall([s * 1.3, 0, -0.45], [0, -s * 1.12, 0], 1.7, 2.9, stuff), wall([s * 1.55, 0, 0.95], [0, -s * 1.57, 0], 1.3, 2.9, stuff);
  wall([0, 1.62, -0.35], [1.22, 0, 0], 2.4, 1.7, stuff), wall([0, -1.62, -0.35], [-1.22, 0, 0], 2.4, 1.7, stuff);
  wall([0, 0, 1.75], [0, Math.PI, 0], 3.0, 2.9, stuff);
  // long soft lamps in the corners, and the rails one holds on to
  for (const s of [-1, 1]) {
    y.box("dark", 0.09, 0.9, 0.06, [s * 1.12, 0.7, -1.05], [0, -s * 0.6, 0], 0.02), mesh(new THREE.BoxGeometry(0.016, 0.8, 0.014), new THREE.MeshBasicMaterial({ color: 0xa8b0bc }), [s * 1.1, 0.7, -1.02], [0, -s * 0.6, 0]);
    y.rod("strut", [s * 0.56, -0.2, -1.08], [s * 0.56, 0.3, -1.08], 0.014, 10), y.rod("strut", [s * 0.56, -0.2, -1.15], [s * 0.56, -0.2, -1.08], 0.012, 8), y.rod("strut", [s * 0.56, 0.3, -1.15], [s * 0.56, 0.3, -1.08], 0.012, 8);
  }
  // the hull behind it all: closed on every side and as full as the walls before it, so that one may turn right round; only the window is left free
  for (const k of [-1, 1]) wall([k * 1.8, 0, 0.32], [0, (-k * Math.PI) / 2, 0], 3.3, 3.9, stuff), wall([0, k * 1.95, 0.32], [(k * Math.PI) / 2, 0, 0], 3.6, 3.3, stuff);
  wall([0, 0, 1.95], [0, Math.PI, 0], 3.6, 3.9, stuff);
  {
    const hull = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.75, metalness: 0.4, side: THREE.DoubleSide });
    const sheet = (w, h, at) => mesh(new THREE.PlaneGeometry(w, h), hull, at);
    for (const k of [-1, 1]) sheet(1.4, 3.9, [k * 1.12, 0, -1.34]);
    sheet(0.85, 1.37, [0, 1.265, -1.335]), sheet(0.85, 1.37, [0, -1.265, -1.335]);
  }
  const doll = fittings(cabin, y, mesh);
  y.done(cabin);
  const crew = [-1, 1].map((s) => { const g = crewman(s); g.position.set(s * 0.41, -2.3, -0.56), cabin.add(g); return g; });
  const mirrored = cabinRoom(renderer);
  cabin.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) (o.material.envMap = mirrored), (o.material.envMapIntensity = o.material.vertexColors ? 0.16 : 0.34); });
  const behind = new THREE.PointLight(0xbfd0ea, 1.1, 4.5, 1.6);
  behind.position.set(0, 0.9, 1.25), cabin.add(behind);
  return { crew, doll };
}
