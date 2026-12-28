// Things that tell one place from another: name tags, a living Earth, probes and satellites.
import { filmNoise } from "./sunfire.js";
import * as THREE from "three";
import { sign } from "../walk.js";
import { V, materials, parts, glow } from "./kit.js";

// a small name tag standing in the world or the sky; pick the text by ctx.lang: tag(scene, { de, en }[lang], ...)
export function tag(scene, text, at, size = 1) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(text), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sprite.scale.set(size * 4, size, 1);
  sprite.position.copy(at);
  scene.add(sprite);
  return sprite;
}

export const load = (name, colour = true) => {
  const map = new THREE.TextureLoader().load(new URL(`../textures/${name}`, import.meta.url).href);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};

// the Earth with day, city lights at night, drifting clouds and the blue rim of its air; sun: direction to the Sun (kept, may change)
export function livingEarth(radius, sun, phone) {
  const group = new THREE.Group();
  const uniforms = { uDay: { value: load(phone ? "earth_day_4k.jpg" : "earth_day_8k.jpg") }, uNight: { value: load("earth_lights_4k.jpg") }, uCloud: { value: load("earth_clouds.webp", false) }, uSun: { value: sun }, uTurn: { value: 0 }, uShade: { value: 1 }, uHeat: { value: 0 }, uDusk: { value: 1 }, uNoise: { value: filmNoise() } };
  const vertexShader = "varying vec2 vUv; varying vec3 vN, vW, vP; void main() { vUv = uv; vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
  const ground = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 96), new THREE.ShaderMaterial({
    uniforms, vertexShader,
    fragmentShader: `
      uniform sampler2D uDay, uNight, uCloud; uniform vec3 uSun; uniform float uTurn, uShade, uHeat, uDusk; varying vec2 vUv; varying vec3 vN, vW;
      varying vec3 vP;
      uniform sampler2D uNoise;
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        vec2 v = texture2D(uNoise, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 256.0).rg; return mix(v.g, v.r, f.z); }
      float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
      float ridge(vec3 p) { return 1.0 - abs(noise(p) * 2.0 - 1.0); }
      float seaAt(vec2 uv) { vec3 t = pow(texture2D(uDay, uv).rgb, vec3(0.4545)); return smoothstep(0.0, 0.08, t.b - max(t.r, t.g * 0.9)); }
      void main() {
        vec3 n = normalize(vN), eye = normalize(cameraPosition - vW), sun = normalize(uSun);
        float light = dot(n, sun), day = smoothstep(-0.18, 0.28, light);
        vec3 land = texture2D(uDay, vUv).rgb;
        float cloud = texture2D(uCloud, vUv + vec2(uTurn, 0.0)).r;
        float sea = smoothstep(0.02, 0.1, land.b - land.r);
        vec3 lit = mix(land, vec3(1.0), cloud * 0.85) * (max(light, 0.0) * 1.35 + 0.04);
        lit += vec3(1.0, 0.85, 0.6) * sea * (1.0 - cloud) * pow(max(dot(reflect(-sun, n), eye), 0.0), 40.0) * 0.9;
        vec3 dark = texture2D(uNight, vUv).rgb * vec3(2.2, 1.7, 1.1) * (1.0 - cloud * 0.7);
        vec3 col = mix(dark, lit, day);
        col += vec3(1.0, 0.35, 0.1) * exp(-pow(light * 7.0, 2.0)) * 0.12 * uDusk; // the band of dawn and dusk
        float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
        // next to a red giant, as in the future film: continents charred but still to be read, old sea floors black and broken, shores aglow
        if (uHeat > 0.001) {
          vec3 p = vP, day_ = pow(land, vec3(0.4545));
          float dry = seaAt(vUv), lum = dot(day_, vec3(0.3, 0.55, 0.15));
          float high = fbm(p * 13.0) + 0.5 * fbm(p * 37.0), grain = fbm(p * 26.0);
          vec3 w = vec3(fbm(p * 4.0), fbm(p * 4.0 + 7.0), fbm(p * 4.0 + 13.0)) - 0.5;
          vec3 charred = vec3(0.78, 0.5, 0.33) * (pow(lum, 0.8) * 1.5 + 0.07) * (0.75 + 0.5 * grain);
          vec3 basalt = vec3(0.075, 0.045, 0.04) * (0.6 + 0.8 * high);
          vec3 s = mix(charred, basalt, dry) * (0.7 + 0.5 * high);
          float coast = max(abs(seaAt(vUv + vec2(0.0028, 0.0)) - dry), abs(seaAt(vUv + vec2(0.0, 0.0056)) - dry));
          float crack = pow(ridge(p * 7.0 + w * 3.0), 22.0) + pow(ridge(p * 17.0 + w * 4.0 + 7.0), 26.0) * 0.6;
          float lake = smoothstep(0.55, 0.7, fbm(p * 4.5 + w * 2.5 + 21.0));
          float hot = dry * (crack * 1.2 + lake * (0.3 + noise(p * 40.0) * 0.6)) + (1.0 - dry) * crack * 0.25 + coast * 1.1;
          vec3 burnt = s * (max(light, 0.0) * 1.15 + 0.07) + mix(vec3(1.4, 0.24, 0.02), vec3(1.8, 1.05, 0.35), smoothstep(0.55, 1.25, hot)) * hot;
          col = mix(col, pow(burnt, vec3(2.2)), uHeat);
        }
        col += mix(vec3(0.25, 0.55, 1.0), vec3(1.0, 0.35, 0.08), uHeat) * rim * (day * 0.95 + 0.06 * uDusk);
        gl_FragColor = vec4(col * uShade, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.045, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uSun: uniforms.uSun, uShade: uniforms.uShade, uDusk: uniforms.uDusk }, vertexShader, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `
      uniform vec3 uSun; uniform float uShade, uDusk; varying vec3 vN, vW;
      void main() {
        vec3 n = normalize(vN), eye = normalize(cameraPosition - vW);
        float rim = pow(clamp(-dot(n, eye) * 3.6, 0.0, 1.0), 2.0);
        gl_FragColor = vec4(vec3(0.3, 0.6, 1.0) * rim * (0.15 * uDusk + 0.85 * smoothstep(-0.25, 0.4, dot(n, normalize(uSun)))) * uShade, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  group.add(ground, air);
  group.userData.uniforms = uniforms;
  return group;
}

const gold = (m) => m.foil;

// a satellite with two wings and a dish
export function satellite(scale = 1) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(0.5, 0.6, 0.5, gold(m));
  for (const s of [-1, 1]) p.box(1.5, 0.5, 0.02, m.panel, [s * 1.05, 0, 0]), p.rod([s * 0.25, 0, 0], [s * 0.32, 0, 0], 0.03, m.metal);
  p.add(new THREE.SphereGeometry(0.28, 24, 12, 0, 6.3, 0, 1.0), m.white, [0, -0.25, 0.3], [-1.9, 0, 0]);
  p.rod([0, 0.3, 0], [0, 0.75, 0], 0.012, m.metal);
  g.scale.setScalar(scale);
  return g;
}

// the probe Dawn at Vesta and Ceres: a small body, very long wings (almost 20 m tip to tip), three ion engines
export function dawnProbe() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(1.3, 1.6, 1.3, gold(m));
  for (const s of [-1, 1]) {
    p.rod([s * 0.65, 0, 0], [s * 1.2, 0, 0], 0.06, m.metal);
    for (let k = 0; k < 5; k++) p.box(1.55, 2.2, 0.04, m.panel, [s * (2.0 + k * 1.62), 0, 0]);
  }
  p.add(new THREE.SphereGeometry(0.8, 32, 16, 0, 6.3, 0, 0.95), m.white, [0, 0, 0.35], [Math.PI / 2, 0, 0]);
  for (const x of [-0.4, 0, 0.4]) p.cyl(0.13, 0.19, 0.22, m.dark, [x, -0.9, 0]);
  const jet = glow(1.6, [[0, "rgba(170,210,255,1)"], [0.3, "rgba(60,130,255,0.55)"], [1, "rgba(0,0,0,0)"]]);
  jet.position.set(0, -1.3, 0);
  g.add(jet);
  return g;
}

// MESSENGER at Mercury: the body behind its cloth sunshade, two narrow wings, the magnetometer on a long boom
export function messenger() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(1.2, 1.3, 1.1, gold(m));
  p.add(new THREE.CylinderGeometry(1.35, 1.35, 2.3, 32, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.7, side: THREE.DoubleSide }), [0, 0, -0.45]);
  for (const s of [-1, 1]) p.rod([s * 0.6, 0, 0], [s * 1.5, 0, 0], 0.04, m.metal), p.box(1.7, 0.75, 0.03, m.panel, [s * 2.35, 0, 0]);
  p.rod([0, -0.6, 0.3], [0, -3.6, 1.6], 0.025, m.metal);
  p.box(0.18, 0.18, 0.18, m.white, [0, -3.6, 1.6]);
  p.cyl(0.28, 0.32, 0.4, m.dark, [0, 0.85, 0.2]);
  // the wings are two thirds mirrors, to stay cool: bright strips between the cells
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) p.box(0.12, 0.76, 0.012, m.metal, [s * (1.74 + k * 0.4), 0, 0.022]);
    p.box(1.74, 0.03, 0.05, m.metal, [s * 2.35, 0.39, 0]), p.box(1.74, 0.03, 0.05, m.metal, [s * 2.35, -0.39, 0]);
  }
  // instruments on the deck, the flat antennas, the small thrusters and the big one below
  p.box(0.42, 0.28, 0.34, m.foil, [-0.3, -0.75, 0.25]);
  p.cyl(0.09, 0.11, 0.24, m.dark, [-0.3, -0.98, 0.25]);
  p.cyl(0.14, 0.14, 0.18, m.white, [0.32, -0.74, 0.1], [0, 0, 0], 32);
  p.box(0.46, 0.46, 0.04, m.white, [0.1, 0.05, 0.58]);
  for (const [x, z] of [[-0.55, -0.5], [0.55, -0.5], [-0.55, 0.5], [0.55, 0.5]]) p.cyl(0.05, 0.09, 0.14, m.metal, [x, -0.72, z]);
  p.cyl(0.14, 0.26, 0.32, m.metal, [0, -0.8, -0.3]);
  // the sunshade is quilted ceramic cloth on a frame: its ribs and hems, and the struts that hold it off the body
  const hem = new THREE.MeshStandardMaterial({ color: 0x9a9486, roughness: 0.6, metalness: 0.4 });
  const arc = (a) => [Math.sin(a) * 1.362, Math.cos(a) * 1.362 - 0.45];
  for (const y of [-1.15, -0.38, 0.38, 1.15])
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const [x, z] = arc(-0.9 + (i / 16) * 1.8); return V(x, y, z); })), 32, 0.016, 6), hem));
  for (const a of [-0.9, -0.3, 0.3, 0.9]) { const [x, z] = arc(a); p.rod([x, -1.15, z], [x, 1.15, z], 0.016, hem); p.rod([x * 0.45, 0, 0.45], [x, 0, z], 0.022, m.metal); }
  // foil blankets taped in panels, two star cameras with their hoods, a small dish, thruster clusters at the corners
  for (const [x, y] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]]) p.box(0.52, 0.52, 0.03, m.gold, [x, y, -0.57]);
  for (const x of [-0.42, 0.42]) p.cyl(0.09, 0.13, 0.3, m.dark, [x, 0.55, -0.66], [-1.9, 0, x]), p.cyl(0.06, 0.06, 0.02, m.metal, [x, 0.5, -0.82], [-1.9, 0, x]);
  p.add(new THREE.SphereGeometry(0.34, 32, 10, 0, 6.2832, 0, 0.7), m.white, [-0.75, 0.55, -0.2], [0, 0, 2.2]);
  for (const sx of [-0.62, 0.62]) for (const sy of [-0.68, 0.68]) for (const k of [-0.09, 0.09]) p.cyl(0.028, 0.055, 0.1, m.metal, [sx + k, sy, -0.45], [sy > 0 ? -0.5 : 2.6, 0, 0]);
  return g;
}

// a beam between two points (a laser, a radar echo)
export function beam(from, to, colour, width = 0.05) {
  const dir = to.clone().sub(from), length = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(width, width, length, 8, 1, true), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return mesh;
}
