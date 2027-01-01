// Two films on Mars: how a rover came down on ropes, and the flood that tore a canyon open billions of years ago.
import * as THREE from "three";
import { V, rand, noise, smooth, crater, stars, materials, parts, surfaceMaps, ground, surfaceOf, stones, airSky, sunLight, mirror } from "./kit.js";
import { load } from "./extras.js";
import { worked, fireball, parachute } from "./orion.js";
import { perseverance, deltaFront, rubble, driving, DELTA } from "./marsdrive.js";
import { billows, sounds, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { torrent, frontOf, SPEED, SET_OUT, SOURCE } from "./torrent.js";

// ---- the sky crane
// the floor of the crater as it is: brown sand with grey rock under it, not red
const SAND = { base: [146, 104, 74], spread: 44, stones: 950, pits: 14, regolith: 260, cracks: 0, seed: 77 };

const SOFT = `vec3 own3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(own3(i).x, own3(i + vec2(1.0, 0.0)).x, f.x), mix(own3(i + vec2(0.0, 1.0)).x, own3(i + 1.0).x, f.x), f.y); }`;

// what lies between the points of the net: small craters of three sizes and the ripples of the wind, reckoned for every pixel
function lived(mesh, k = 1) {
  const before = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    shader.uniforms.uRelief = mesh.material.userData.relief ??= { value: 1 };
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `
      uniform float uRelief;
      ${SOFT}
      float bowls(vec2 p, float cell, float want) {
        p = mat2(0.86, -0.51, 0.51, 0.86) * p / cell; vec3 h = own3(floor(p)); if (h.z > want) return 0.0;
        float r = 0.1 + 0.17 * h.x * h.y, d = length(fract(p) - 0.32 - 0.36 * h.xy) / r, age = 0.35 + 0.65 * fract(h.z * 57.0);
        return cell * r * age * (0.42 * (d * d - 1.0) * step(d, 1.0) + 0.16 * exp(-pow((d - 1.0) * 3.2, 2.0)));
      }
      float land(vec2 p) {
        float wide = soft2(p * 0.02), sand = smoothstep(0.42, 0.66, wide), w = p.x * 0.8 + p.y * 0.5 + (soft2(p * 0.05) - 0.5) * 26.0;
        float dune = pow(0.5 + 0.5 * sin(w * 0.62 + soft2(p * 0.21) * 2.2), 2.0) * 0.55 * sand;
        return bowls(p, 90.0, 0.5) + bowls(p + 31.0, 34.0, 0.5) + bowls(p + 77.0, 12.0, 0.42) + dune + soft2(p * 0.7) * 0.3 * (1.0 - sand);
      }
      void main() {`)
      .replace("#include <roughnessmap_fragment>", `float beyond = smoothstep(9.0, 42.0, length(vViewPosition)), flatland = smoothstep(0.55, 0.85, abs(lie.y));
        vec2 lp = vLand.xz * ${k.toFixed(2)}; float sands = smoothstep(0.42, 0.66, soft2(lp * 0.02)), slabs = smoothstep(0.5, 0.62, soft2(lp * 0.055 + 9.0) * 0.7 + soft2(lp * 0.31) * 0.3) * (1.0 - sands);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.1, 1.0, 0.9), sands) * mix(vec3(1.0), vec3(0.66, 0.7, 0.76), slabs * 0.8);
        float drift = smoothstep(0.5, 0.66, soft2(vLand.xz * 0.085 + 4.0) * 0.75 + soft2(vLand.xz * 0.37) * 0.25) * flatland * (1.0 - smoothstep(60.0, 130.0, length(vLand.xz)));
        float ripple = dot(vLand.xz, vec2(0.83, 0.56)) * 15.0 + soft2(vLand.xz * 0.9) * 7.0 + soft2(vLand.xz * 0.23) * 12.0;
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.56, 0.5, 0.52), vec3(0.8, 0.7, 0.66), pow(0.5 + 0.5 * sin(ripple), 3.0)), drift);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.16, 1.02, 0.86), smoothstep(0.55, 0.75, soft2(vLand.xz * 0.045 + 21.0)) * (1.0 - drift));
        float underfoot = 1.0 - smoothstep(7.0, 18.0, length(vViewPosition)), grit = soft2(vLand.xz * 17.0) * 0.6 + soft2(vLand.xz * 41.0) * 0.4, clod = soft2(vLand.xz * 4.3 + 7.0);
        diffuseColor.rgb *= mix(1.0, (0.62 + 0.76 * grit) * (0.82 + 0.36 * clod), underfoot);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.7, 1.6, 1.5), underfoot * smoothstep(0.74, 0.82, soft2(vLand.xz * 29.0 + 3.0)));
        #include <roughnessmap_fragment>`)
      .replace("#include <emissivemap_fragment>", `if (underfoot > 0.0) { float e = 0.02; vec2 p0 = vLand.xz * 9.0; float h0 = soft2(p0); vec2 lift_ = vec2(soft2(p0 + vec2(e * 9.0, 0.0)) - h0, soft2(p0 + vec2(0.0, e * 9.0)) - h0) / (e * 9.0);
          normal = normalize(normal - (viewMatrix * vec4(lift_.x, 0.0, lift_.y, 0.0)).xyz * 0.45 * underfoot * flatland * uRelief); }
        if (drift > 0.0) normal = normalize(normal - (viewMatrix * vec4(0.83, 0.0, 0.56, 0.0)).xyz * cos(ripple) * 0.42 * uRelief * uRelief * drift * (1.0 - smoothstep(14.0, 45.0, length(vViewPosition))));
        if (beyond > 0.0) { float e = 0.35 + length(vViewPosition) * 0.0025, l0 = land(lp); vec2 dl = vec2(land(lp + vec2(e, 0.0)) - l0, land(lp + vec2(0.0, e)) - l0) / e;
          normal = normalize(normal - (viewMatrix * vec4(dl.x, 0.0, dl.y, 0.0)).xyz * 1.5 * uRelief * beyond * flatland); }
        #include <emissivemap_fragment>`);
  };
  return mesh;
}

// painted onto what flew through the fire: plates, bolts, burnt streaks (up = the way the hot gas flowed)
function burnt(base, { across = 12, up = 4, scorch = 0.6, tiles = false, seed = 4 } = {}) {
  const c = document.createElement("canvas"), random = rand(seed), W = 1024, H = 512;
  c.width = W, c.height = H;
  const g = c.getContext("2d"), w = W / across, h = H / up;
  g.fillStyle = base, g.fillRect(0, 0, W, H);
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const x = i * w + (tiles && j % 2 ? w / 2 : 0), v = random();
    for (const o of [0, -W]) (g.fillStyle = v < 0.5 ? `rgba(40,26,14,${(0.5 - v) * 0.36})` : `rgba(255,246,230,${(v - 0.5) * 0.24})`), g.fillRect(x + o, j * h, w, h), (g.strokeStyle = "rgba(24,18,14,0.65)"), (g.lineWidth = tiles ? 3 : 2), g.strokeRect(x + o, j * h, w, h);
    if (!tiles) for (const [a, b] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7], [w / 2, 7], [w / 2, h - 7]]) (g.fillStyle = "rgba(30,26,22,0.8)"), g.beginPath(), g.arc(x + a, j * h + b, 2.2, 0, 6.3), g.fill();
  }
  for (let i = 0; i < 420; i++) {
    const x = random() * W, y = H - random() ** 2 * H * 0.7, l = 30 + random() * 240, q = g.createLinearGradient(0, y, 0, y - l);
    q.addColorStop(0, `rgba(26,16,10,${random() * 0.3 * scorch})`), q.addColorStop(1, "rgba(26,16,10,0)"), (g.fillStyle = q), g.fillRect(x, y - l, 2 + random() * 16, l);
  }
  for (let i = 0; i < 2600; i++) (g.fillStyle = random() < 0.5 ? `rgba(20,14,10,${random() * 0.22})` : `rgba(255,240,215,${random() * 0.14})`), g.fillRect(random() * W, random() * H, 1 + random() * 3, 1 + random() * 5);
  const map = new THREE.CanvasTexture(c);
  return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 8), (map.wrapS = THREE.RepeatWrapping), map;
}

const plain = (x, z) => {
  const far = Math.hypot(x, z), calm = smooth(far, 14, 120);
  let h = (noise(x / 120 + 3, z / 120) - 0.5) * 34 * calm + (noise(x / 38, z / 38 + 7) - 0.5) * 7 * calm + (noise(x / 9, z / 9) - 0.5) * 0.7 * (0.3 + calm) + (noise(x / 2.4, z / 2.4) - 0.5) * 0.12;
  for (const [a, b, r, d] of [[-150, -210, 60, 13], [210, -120, 85, 18], [90, -420, 120, 24], [-420, -60, 150, 30], [-300, -620, 170, 34], [480, -520, 190, 36], [60, 230, 70, 14], [-46, -78, 13, 2.6], [58, -52, 9, 1.8], [30, 74, 15, 3], [-90, 60, 21, 4], [700, 200, 220, 44], [-800, 500, 260, 50]]) h += crater(Math.hypot(x - a, z - b), r, d);
  // the old delta: a flat-topped bank with steps
  const edge = smooth(-z + noise(x / 60, 1) * 90 + x * 0.25, 640, 760);
  return h + (Math.floor(edge * 4) / 4 + smooth((edge * 4) % 1, 0.5, 1) / 4) * 46;
};

// the heat shield: large blocks of carbon felt, laid in rings round a middle one, warm tan with pale joints until the fire takes them
const felt = (HOT) => worked(`
  float r = length(vAt.xz), a = atan(vAt.x, vAt.z), row = floor((r + 0.21) / 0.42), n = row < 0.5 ? 1.0 : floor(row * 6.6), u = a / 6.2832 * n + mod(row, 2.0) * 0.5;
  float own = h21(vec2(mod(floor(u), n), row)), across = n > 1.5 ? min(fract(u), 1.0 - fract(u)) * max(r, 0.2) * 6.2832 / n : 1.0, round_ = abs(fract((r + 0.21) / 0.42 + 0.5) - 0.5) * 0.42;
  float gap = 1.0 - smoothstep(0.005, 0.005 + px, min(across, round_));
  float grain = film4(vAt * 60.0), cloud = film4(vAt * 2.3 + own), flow = film4(vec3(a * 18.0, r * 1.3, 2.0));
  col = mix(vec3(0.36, 0.2, 0.07), vec3(0.52, 0.32, 0.12), own * 0.6 + cloud * 0.4) * (0.86 + 0.28 * grain);
  col *= 0.82 + 0.36 * own; col = mix(col, vec3(0.8, 0.68, 0.46), gap * 0.8);
  col = mix(col, mix(vec3(0.11, 0.055, 0.028), vec3(0.02, 0.015, 0.012), smoothstep(0.35, 0.7, flow)) * (0.8 + 0.4 * grain), uChar * (0.55 + 0.45 * smoothstep(0.3, 0.7, flow * 0.6 + cloud * 0.5)));
  rough_ = 0.88 - 0.2 * smoothstep(0.6, 0.85, grain); relief = (grain - 0.5) * 0.011 * near - gap * 0.012 + (own - 0.5) * 0.006;
  float stream = film4(vec3(a * 9.0, r * 2.0 - uGlow * 2.0, 7.0)), hot = uGlow * (0.45 + 0.85 * smoothstep(0.3, 0.75, stream) + 1.2 * gap);
  glow_ = (vec3(1.0, 0.24, 0.03) * hot + vec3(0.8, 0.42, 0.12) * hot * hot * 0.4) * 0.65;`, { side: THREE.DoubleSide }, { uGlow: HOT, uChar: HOT });
// the back shell: cork and silica under white paint, sprayed panel by panel; browned from the rim up after the fire
const white = (CHAR) => worked(`
  float a = atan(vAt.x, vAt.z), u = a / 6.2832 * 12.0, v = (vAt.y - 0.8) / 0.56; vec2 id = vec2(floor(u), floor(v)), f = fract(vec2(u, v)); float own = h21(id);
  float seam = 1.0 - smoothstep(0.003, 0.003 + px, min(min(f.x, 1.0 - f.x) * length(vAt.xz) * 0.52, min(f.y, 1.0 - f.y) * 0.56));
  float grain = film4(vAt * 70.0), cloud = film4(vAt * 3.0), run = film4(vec3(a * 26.0, vAt.y * 1.3, 4.0));
  col = vec3(0.66, 0.65, 0.61) * (0.93 + 0.08 * own) * (0.94 + 0.12 * cloud) * (0.97 + 0.06 * grain);
  col *= 1.0 - 0.16 * smoothstep(0.55, 0.85, run); col = mix(col, vec3(0.22, 0.2, 0.17), seam * 0.85);
  float rivet = (1.0 - smoothstep(0.008, 0.008 + px, length(vec2((fract(u * 7.0) - 0.5) * length(vAt.xz) * 0.0748, (min(f.y, 1.0 - f.y) - 0.07) * 0.56)))) * near;
  col = mix(col, vec3(0.45, 0.43, 0.4), rivet);
  float soot = uChar * smoothstep(2.4, 0.8, vAt.y + (film4(vec3(a * 7.0, vAt.y, 8.0)) - 0.5) * 1.8);
  col = mix(col, vec3(0.34, 0.2, 0.09), smoothstep(0.1, 0.6, soot)); col = mix(col, vec3(0.06, 0.04, 0.03), smoothstep(0.65, 1.0, soot));
  rough_ = 0.4 + 0.24 * cloud; metal_ = 0.12; relief = (grain - 0.5) * 0.004 * near - seam * 0.009 + rivet * 0.007 + (own - 0.5) * 0.004;`, { side: THREE.DoubleSide }, { uChar: CHAR });

// the table mountains round the flood: direction (degrees; ahead is 270), distance, half width, half depth, height
const MESAS = [[247, 1500, 230, 150, 230], [284, 1750, 380, 190, 190], [300, 1330, 95, 80, 150], [222, 1280, 170, 130, 165], [325, 1620, 260, 160, 250], [8, 1420, 190, 150, 140],
  [52, 1700, 420, 200, 180], [96, 1380, 130, 110, 205], [134, 1650, 300, 170, 160], [178, 1500, 110, 90, 120], [196, 1900, 340, 180, 260]];

// what lies beyond the square of the floor: the same ground out to where the air swallows it, and on it the rim of the
// crater, a broken chain of mountains all round
function beyond(floorMaterial, phone, { height = plain, from = 1550, to = 3700, at_ = 2350, wide = 340, key = "mars-beyond", mesas = null } = {}) {
  const round = mesas ? (phone ? 520 : 960) : phone ? 260 : 420, out = mesas ? (phone ? 90 : 150) : phone ? 40 : 64, at = [], uv = [], colour = [], index = [];
  for (let j = 0; j <= out; j++) for (let i = 0; i <= round; i++) {
    const a = (i / round) * 6.2832, r = from + (to - from) * (j / out) ** 1.15, x = Math.cos(a) * r, z = Math.sin(a) * r;
    // (noise read on a circle, so that the chain closes on itself)
    const u = Math.cos(a) * 6, w = Math.sin(a) * 6, tall = 90 + noise(u + 11, w) ** 2 * 360 + noise(u * 3.3, w * 3.3 + 5) * 90;
    const ridge = Math.exp(-(((r - at_ - (noise(u * 1.7 + 3, w * 1.7) - 0.5) * wide * 1.5) / wide) ** 2));
    let lift = ridge * (tall + (noise(x / 90, z / 90) - 0.5) * 75 + (noise(x / 27, z / 27 + 4) - 0.5) * 22), steep = ridge * 1.3;
    if (mesas) {
      // as Mars has them where such floods ran: far off the broad, worn rim of a crater, and before it table mountains, flat on
      // top, with a steep wall above a skirt of fallen rubble
      const swell = Math.exp(-(((r - 2000 - (noise(u * 0.8 + 3, w * 0.8) - 0.5) * 500) / 430) ** 2));
      lift = swell * (35 + noise(u * 0.9 + 11, w * 0.9) * 105) + (noise(x / 120, z / 120) - 0.5) * 9 * smooth(r, from, from + 250);
      steep = swell * 0.3;
      for (const [turn, far, wide_, deep_, tall_] of mesas) {
        // broader than high, as such worn remains are
        const sx = wide_ * 1.3, sz = deep_ * 1.2, h = tall_ * 0.72;
        const t = (turn * Math.PI) / 180, dx = x - Math.cos(t) * far, dz = z - Math.sin(t) * far, along = -dx * Math.sin(t) + dz * Math.cos(t), deep = dx * Math.cos(t) + dz * Math.sin(t);
        const d = Math.hypot(along / sx, deep / sz) + (noise(x / 110 + turn, z / 110) - 0.5) * 0.5 + (noise(x / 34, z / 34 + turn) - 0.5) * 0.16;
        if (d > 1.9) continue;
        const skirt = (1 - smooth(d, 0.98, 1.75)) ** 1.6, wall = 1 - smooth(d, 0.92, 1.04), own = h * (0.36 * skirt + 0.64 * wall) + wall * (noise(x / 60, z / 60 + 7) - 0.5) * 10;
        if (own > lift) (lift = own), (steep = skirt * 0.6 + 0.2);
      }
    }
    const y = height(x, z) + 2.5 * smooth(r, from, from + 150) - 1.5 + lift;
    at.push(x, y, z), uv.push(x / 3400, -z / 3400);
    const patch = 0.82 + noise(x / 60, z / 60) * 0.24 + noise(x / 210, z / 210) * 0.24 - 0.06, rock = Math.min(1, steep);
    colour.push(patch * (1 - rock * 0.22), patch * (1 - rock * 0.28), patch * (1 - rock * 0.3));
    if (i < round && j < out) { const n = j * (round + 1) + i; index.push(n, n + 1, n + round + 1, n + 1, n + round + 2, n + round + 1); }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), shape.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)), shape.setIndex(index), shape.computeVertexNormals();
  const material = floorMaterial.clone();
  material.transparent = true;
  material.onBeforeCompile = (shader, gl) => {
    floorMaterial.onBeforeCompile(shader, gl);
    // the walls of the table mountains show the beds they are made of
    if (mesas) shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `float face = 1.0 - smoothstep(0.62, 0.9, abs(normalize((vec4(vNormal, 0.0) * viewMatrix).xyz).y));
      float layer = soft2(vec2(vLand.y * 0.085 + soft2(vLand.xz * 0.012) * 0.7, 4.0)) * 0.65 + soft2(vec2(vLand.y * 0.3, 11.0)) * 0.35;
      diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.45, 0.42, 0.44), vec3(1.25, 1.16, 1.02), smoothstep(0.3, 0.7, layer)) * (0.75 + 0.5 * soft2(vec2((vLand.x + vLand.z) * 0.06, vLand.y * 0.02))), face * step(8.0, vLand.y));
      #include <roughnessmap_fragment>`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>\n gl_FragColor.a *= 1.0 - smoothstep(${(to - 1200).toFixed(1)}, ${(to - 100).toFixed(1)}, length(vLand.xz));`);
  };
  material.customProgramCacheKey = () => key;
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

// thin streaks of ice crystals, high up, drifting
function iceClouds() {
  const uniforms = { uTime: { value: 0 }, uTone: { value: new THREE.Color(0xf2e6dc) }, uNoise: { value: filmNoise() } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1350, 64, 24, 0, 6.2832, 0, 1.5), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime; uniform vec3 uTone; varying vec3 vD; ${FILM}
      void main() {
        vec3 d = normalize(vD); vec2 p = d.xz / (d.y + 0.12) + vec2(uTime * 0.006, 0.0);
        float warp = film4(vec3(p * 0.7, 2.0)), band = smoothstep(0.46, 0.74, film4(vec3(p * vec2(0.55, 0.9) + warp, 5.0))), threads = film5(vec3(p.x * 1.1 + warp * 2.4, p.y * 7.0 + warp * 3.0, uTime * 0.01));
        float a = band * smoothstep(0.34, 0.78, threads) * smoothstep(0.03, 0.2, d.y) * (1.0 - smoothstep(0.7, 1.0, d.y));
        gl_FragColor = vec4(uTone, a * 0.6);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -2, mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// machined aluminium plate: brushed, joined with grooves, a row of rivets along every joint, here and there a darker sheet
const alloy = (tone, wide = 0.42, shine = 0.3) => worked(`
  float a = atan(vAt.x, vAt.z), rr = max(length(vAt.xz), 0.25), u = a * rr / ${wide.toFixed(2)}, v = vAt.y / ${(wide * 0.62).toFixed(3)} + rr / ${(wide * 0.9).toFixed(3)};
  vec2 id = vec2(floor(u), floor(v)), f = fract(vec2(u, v)); float own = h21(id), dx = min(f.x, 1.0 - f.x) * ${wide.toFixed(2)}, dy = min(f.y, 1.0 - f.y) * ${(wide * 0.62).toFixed(3)};
  float seam = 1.0 - smoothstep(0.004, 0.004 + px, min(dx, dy));
  float rivet = max((1.0 - smoothstep(0.007, 0.007 + px, length(vec2(dx - 0.026, (fract(v * 5.0) - 0.5) * ${(wide * 0.124).toFixed(4)})))), (1.0 - smoothstep(0.007, 0.007 + px, length(vec2((fract(u * 6.0) - 0.5) * ${(wide / 6).toFixed(4)}, dy - 0.026))))) * near;
  float line = film4(vec3(a * 6.0, vAt.y * 130.0 + rr * 90.0, rr * 8.0)), stain = film4(vAt * 3.5 + own * 9.0), scratch = smoothstep(0.72, 0.8, film4(vec3(vAt.x * 55.0, vAt.y * 4.0, vAt.z * 55.0)));
  col = vec3(${tone}) * (0.82 + 0.3 * own) * (0.78 + 0.32 * stain + 0.16 * line);
  col = col * (1.0 - 0.75 * seam) + vec3(0.25) * rivet + vec3(0.12) * scratch;
  metal_ = 0.93; rough_ = ${shine.toFixed(2)} + 0.2 * line + 0.18 * stain - 0.1 * scratch;
  relief = rivet * 0.008 - seam * 0.008 + (stain - 0.5) * 0.006 + (line - 0.5) * 0.0012 * near;`, { side: THREE.DoubleSide });
// blankets of foil, crumpled and taped down
const mylar = (tone) => worked(`
  float big = film4(vAt * 8.0), fold = 1.0 - abs(2.0 * film4(vAt * 15.0 + big) - 1.0), fine = film4(vAt * 50.0);
  col = vec3(${tone}) * (0.65 + 0.65 * big); metal_ = 0.95; rough_ = 0.18 + 0.24 * fine;
  relief = (fold * fold * 0.035 + (big - 0.5) * 0.02) * near;`);
// solar cells: dark blue glass in a grid of silver wires, each cell a shade of its own
const solar = () => worked(`
  float a = atan(vAt.x, vAt.y), rr = length(vAt.xy), u = a * 24.0, v = rr / 0.14; vec2 f = fract(vec2(u, v)); float own = h21(floor(vec2(u, v)));
  float edge = 1.0 - smoothstep(0.004, 0.004 + px, min(min(f.x, 1.0 - f.x) * rr / 24.0, min(f.y, 1.0 - f.y) * 0.14));
  float wire = 1.0 - smoothstep(0.0012, 0.0012 + px, abs(fract(u * 3.0) - 0.5) * rr / 72.0);
  col = mix(vec3(0.012, 0.022, 0.085), vec3(0.04, 0.075, 0.2), own); col = mix(col, vec3(0.62, 0.64, 0.68), max(edge, wire * 0.55 * near));
  metal_ = mix(0.7, 0.95, edge); rough_ = 0.12 + 0.2 * edge; relief = edge * 0.003;`, { side: THREE.DoubleSide });

// the shell the rover travels in: 4.5 m wide; the shield a cone of 70 degrees to each side with a rounded nose
function aeroshell() {
  const g = new THREE.Group(), shield = new THREE.Group(), cruise = new THREE.Group(), HOT = { value: 0 }, CHAR = { value: 0 };
  const m = { ...materials(), metal: alloy("0.66, 0.65, 0.63", 0.3, 0.24), dark: alloy("0.14, 0.13, 0.12", 0.3, 0.36) }, p = parts(g), c = parts(cruise);
  const turn = (list, mat, to) => { const mesh = new THREE.Mesh(new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 128), mat); mesh.castShadow = mesh.receiveShadow = true; to.add(mesh); return mesh; };
  const nose = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * 0.349; nose.push([Math.sin(a) * 1.125, (1 - Math.cos(a)) * 1.125 - 0.011]); }
  turn([...nose, [2.19, 0.714], [2.25, 0.76], [2.23, 0.82]], felt(HOT), shield);
  const skin = white(CHAR);
  turn([[2.23, 0.82], [2.21, 0.93], [1.56, 1.66], [0.8, 2.3], [0.76, 2.34], [0.7, 2.38], [0.47, 3.0], [0.43, 3.04], [0, 3.05]], skin, g);
  // where the skin is at a height and how it leans there, and a thing laid flat on it
  const radius = (y) => (y < 1.66 ? 2.21 - (y - 0.93) * 0.89 : 1.56 - (y - 1.66) * 1.19);
  const on = (a, y, mesh, lift = 0.008) => { const lean = y < 1.66 ? 0.727 : 0.873, r = radius(y) + lift; mesh.position.set(Math.sin(a) * r, y + lift * 0.8, Math.cos(a) * r); mesh.rotation.set(-lean, a, 0, "YXZ"); mesh.castShadow = true; g.add(mesh); return mesh; };
  const soot = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.8 }), sand = new THREE.MeshStandardMaterial({ color: 0x9c8a66, roughness: 0.5, metalness: 0.4 }), grey = alloy("0.4, 0.39, 0.37", 0.2, 0.34);
  // the ring where shield and shell are bolted together
  { const ring = parts(shield); ring.add(new THREE.TorusGeometry(2.24, 0.045, 14, 160), m.metal, [0, 0.75, 0], [Math.PI / 2, 0, 0]); for (let k = 0; k < 64; k++) { const a = (k / 64) * 6.2832; ring.add(new THREE.SphereGeometry(0.026, 10, 8), m.metal, [Math.sin(a) * 2.275, 0.75, Math.cos(a) * 2.275]); } }
  const disc = (a, y, r, mat) => { on(a, y, new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat)); on(a, y, new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 8, 40), m.metal), 0.012); for (let k = 0; k < 8; k++) { const b = (k / 8) * 6.2832; on(a + (Math.cos(b) * (r + 0.03)) / radius(y), y + Math.sin(b) * (r + 0.03) * 0.7, new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), m.metal), 0.012); } };
  for (const side of [0, 3.14159]) {
    for (const [k, mat] of [[-0.62, grey], [-0.45, sand], [-0.28, sand], [-0.11, sand], [0.2, skin], [0.75, grey]]) disc(side + k, 1.12, k === 0.2 || k === 0.75 ? 0.105 : 0.062, mat);
    disc(side + 0.55, 2.0, 0.11, soot);
    // the little steering rockets: pairs of dark throats
    for (const a of [1.35, 1.85]) for (const x of [-0.07, 0.07]) on(side + a + x / 1.4, 1.42, new THREE.Mesh(new THREE.CircleGeometry(0.052, 32), soot)), on(side + a + x / 1.4, 1.42, new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 10, 32), m.metal), 0.012);
    // the rounded square hatch with its ring of rivets
    const corner = (i) => { const t = (i / 40) * 6.2832, c = Math.cos(t), sn = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** 0.4 * 0.25, Math.sign(sn) * Math.abs(sn) ** 0.4 * 0.19]; };
    for (let i = 0; i < 40; i++) { const [x, y] = corner(i); on(side - 0.3 + x / radius(1.6 + y * 0.7), 1.6 + y * 0.7, new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), grey), 0.01); }
  }
  for (let i = 0; i < 96; i++) { const a = (i / 96) * 6.2832; p.add(new THREE.SphereGeometry(0.015, 8, 6), m.metal, [Math.sin(a) * 2.222, 0.92, Math.cos(a) * 2.222]), p.add(new THREE.SphereGeometry(0.012, 8, 6), m.metal, [Math.sin(a) * 0.8, 2.315, Math.cos(a) * 0.8]); }
  p.add(new THREE.TorusGeometry(2.232, 0.022, 10, 160), m.dark, [0, 0.82, 0], [Math.PI / 2, 0, 0]), p.add(new THREE.TorusGeometry(1.562, 0.011, 8, 120), grey, [0, 1.662, 0], [Math.PI / 2, 0, 0]);
  // the lid of the canister
  p.add(new THREE.TorusGeometry(0.72, 0.025, 10, 80), m.metal, [0, 2.37, 0], [Math.PI / 2, 0, 0]), p.add(new THREE.TorusGeometry(0.45, 0.018, 10, 64), grey, [0, 3.02, 0], [Math.PI / 2, 0, 0]);
  p.cyl(0.3, 0.32, 0.04, m.metal, [0, 3.07, 0], [0, 0, 0], 48), p.cyl(0.05, 0.05, 0.1, m.metal, [0.2, 3.1, 0.14]);
  // the cruise stage: a low drum with white radiator plates round it and solar cells on top, the striped copper tanks inside
  const cells = solar(), plate = alloy("0.56, 0.55, 0.52", 0.62, 0.46), copper = mylar("0.83, 0.43, 0.16"), black = mylar("0.07, 0.06, 0.055");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.52, 20, 1, true, a + 0.05, 0.68), plate); wall.position.y = 3.3, wall.castShadow = true, cruise.add(wall);
    const roof = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.2, 16, 2, a + 0.02, 0.74), cells); roof.rotation.x = -Math.PI / 2, roof.position.y = 3.58, cruise.add(roof);
    c.rod([Math.sin(a) * 0.5, 3.08, Math.cos(a) * 0.5], [Math.sin(a) * 1.93, 3.1, Math.cos(a) * 1.93], 0.045, m.metal), c.rod([Math.sin(a) * 1.93, 3.1, Math.cos(a) * 1.93], [Math.sin(a) * 1.2, 3.55, Math.cos(a) * 1.2], 0.03, m.metal);
    // a box wrapped in black film between the spokes
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.26), i % 2 ? black : copper); box.position.set(Math.sin(a + 0.39) * 1.55, 3.2, Math.cos(a + 0.39) * 1.55), box.rotation.y = a + 0.39, box.castShadow = true, cruise.add(box);
  }
  for (const [r, y] of [[1.95, 3.05], [1.95, 3.56], [1.2, 3.58], [2.2, 3.58]]) c.add(new THREE.TorusGeometry(r, 0.042, 14, 120), m.metal, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 2; i++) { const x = i ? 1.3 : -1.3; c.add(new THREE.SphereGeometry(0.33, 32, 24), copper, [x, 3.27, 0]); for (const dy of [-0.16, 0, 0.16]) c.add(new THREE.TorusGeometry(Math.sqrt(0.11 - dy * dy), 0.014, 8, 48), m.dark, [x, 3.27 + dy, 0], [Math.PI / 2, 0, 0]); }
  g.add(shield, cruise);
  return { g, shield, cruise, HOT, CHAR };
}

// the descent stage: a frame with round tanks and four pairs of engines at the corners
function crane() {
  const g = new THREE.Group(), nozzles = [];
  // blankets of thin foil crumpled by hand and taped down in squares, machined and brushed aluminium, black film
  const blanket = (tone, shine) => worked(`float big = film4(vAt * 7.0), fold = 1.0 - abs(2.0 * film4(vAt * 13.0 + big) - 1.0), fine = film4(vAt * 46.0);
    vec3 q = vAt / 0.27; float seam = 1.0 - smoothstep(0.012, 0.012 + px * 4.0, min(min(abs(fract(q.x) - 0.5), abs(fract(q.y + 0.31) - 0.5)), abs(fract(q.z + 0.17) - 0.5)));
    col = vec3(${tone}) * (0.72 + 0.5 * big) * (1.0 - 0.3 * seam); metal_ = 0.92; rough_ = ${shine} + 0.22 * fine;
    relief = (fold * fold * 0.03 + (big - 0.5) * 0.02 + (fine - 0.5) * 0.004) * near;`);
  const brushed = worked(`float line = film4(vec3(vAt.x * 140.0, vAt.y * 12.0, vAt.z * 12.0)), stain = film4(vAt * 5.0);
    col = vec3(0.62, 0.61, 0.59) * (0.72 + 0.3 * stain + 0.25 * line); metal_ = 0.9; rough_ = 0.3 + 0.3 * line; relief = (line - 0.5) * 0.002 * near;`);
  const film = worked(`float big = film4(vAt * 9.0), fine = film4(vAt * 40.0); col = vec3(0.035, 0.032, 0.03) * (0.7 + 0.7 * big); metal_ = 0.55; rough_ = 0.32 + 0.3 * fine; relief = ((big - 0.5) * 0.025 + (fine - 0.5) * 0.004) * near;`);
  const m = { ...materials(), gold: blanket("0.85, 0.57, 0.19", "0.24"), foil: blanket("0.72, 0.72, 0.74", "0.22"), dark: film, metal: brushed }, p = parts(g);
  const frame = worked(`float f = film4(vAt * 30.0), d = film4(vAt * 3.0); col = vec3(0.7, 0.69, 0.66) * (0.82 + 0.28 * d); metal_ = 0.55; rough_ = 0.38 + 0.25 * f; relief = (f - 0.5) * 0.002 * near;`);
  p.cyl(0.78, 0.92, 0.34, frame, [0, 0.1, 0], [0, 0.4, 0], 6);
  p.cyl(0.5, 0.5, 0.24, m.gold, [0, 0.36, 0], [0, 0, 0], 24);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; p.add(new THREE.SphereGeometry(0.42, 32, 20), i ? m.foil : m.gold, [Math.sin(a) * 0.86, 0.34, Math.cos(a) * 0.86]); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.55; p.add(new THREE.SphereGeometry(0.2, 24, 16), m.dark, [Math.sin(a) * 0.95, 0.42, Math.cos(a) * 0.95]); }
  p.box(0.6, 0.3, 0.5, frame, [0, 0.62, 0]), p.cyl(0.3, 0.3, 0.05, m.gold, [0.1, 0.84, 0], [0.12, 0, 0.1], 6), p.rod([-0.3, 0.6, 0.1], [-0.3, 1.25, 0.1], 0.016, m.metal);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    p.rod([sx * 0.55, 0.22, sz * 0.5], [sx * 1.3, 0.12, sz * 1.02], 0.05, frame), p.rod([sx * 0.5, -0.04, sz * 0.45], [sx * 1.3, 0.02, sz * 1.02], 0.05, frame);
    for (const k of [-0.17, 0.17]) {
      p.cyl(0.07, 0.09, 0.2, m.metal, [sx * 1.32, 0.02, sz * 1.02 + k]);
      p.cyl(0.075, 0.18, 0.34, m.dark, [sx * 1.36, -0.24, sz * 1.04 + k], [0, 0, sx * 0.12]);
      nozzles.push([sx * 1.38, -0.4, sz * 1.04 + k, sx]);
    }
  }
  // cables and pipes, and panels wrapped in crumpled foil
  const wire = new THREE.MeshStandardMaterial({ color: 0xb06a28, roughness: 0.6 }), pipe = (list, r2, mat) => p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((v) => V(...v))), 24, r2, 8), mat, [0, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.25; p.box(0.44, 0.24, 0.03, i % 2 ? m.gold : m.foil, [Math.sin(a) * 0.78, 0.1, Math.cos(a) * 0.78], [0.3, a, 0]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pipe([[sx * 0.3, 0.3, sz * 0.3], [sx * 0.6, 0.36, sz * 0.62], [sx * 1.0, 0.2, sz * 0.84], [sx * 1.3, 0.12, sz * 1.0]], 0.018, wire), pipe([[sx * 0.4, 0.28, sz * 0.2], [sx * 0.8, 0.28, sz * 0.52], [sx * 1.3, 0.14, sz * 1.08]], 0.014, m.metal);
  p.add(new THREE.TorusGeometry(0.66, 0.03, 10, 48), m.metal, [0, 0.29, 0], [Math.PI / 2, 0, 0]), p.cyl(0.24, 0.24, 0.16, m.dark, [0, -0.12, 0]);
  // the jets burn almost without a colour: a pale, trembling cone
  const u = { uTime: { value: 0 }, uPower: { value: 0 }, uNoise: { value: filmNoise() } };
  const jets = nozzles.map(([x, y, z, s], i) => {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.62, 5.2, 24, 1, true).translate(0, -2.6, 0), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying float vK; varying vec3 vP, vN, vW; void main() { vK = -position.y / 5.2; vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uTime, uPower; varying float vK; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          float face = pow(abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.8), n = noise(vec3(vP.x * 5.0, vP.y * 1.6 + uTime * 26.0, vP.z * 5.0));
          float a = face * exp(-vK * 3.6) * (0.55 + 0.8 * n) + exp(-vK * 34.0) * 1.4;
          gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.42), vec3(0.75, 0.8, 1.0), exp(-vK * 9.0)) * a * uPower, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    jet.position.set(x, y, z), jet.rotation.z = s * 0.12;
    g.add(jet);
    return { jet, outer: i % 2 === 0 };
  });
  // as NASA draws her: an open frame of struts, big tanks in banded gold foil, silver engine bodies, the landing radar below
  const banded = worked(`float c = film4(vAt * 12.0), band = smoothstep(0.35, 0.65, abs(fract(vAt.y / 0.11) - 0.5) * 2.0);
    col = mix(vec3(0.42, 0.24, 0.07), vec3(0.82, 0.58, 0.22), band) * (0.8 + 0.4 * c); metal_ = 0.92; rough_ = 0.28 + 0.2 * c; relief = (c - 0.5) * 0.01 * near;`);
  for (const x of [-0.55, 0.55]) p.add(new THREE.SphereGeometry(0.4, 40, 28), banded, [x, 0.3, 0.42]);
  const node = (i, r, y) => [Math.sin((i / 8) * 6.2832) * r, y, Math.cos((i / 8) * 6.2832) * r];
  for (let i = 0; i < 8; i++) {
    p.rod(node(i, 1.15, 0.1), node(i + 1, 1.15, 0.1), 0.028, m.metal), p.rod(node(i, 0.8, 0.55), node(i + 1, 0.8, 0.55), 0.022, m.metal);
    p.rod(node(i, 1.15, 0.1), node(i, 0.8, 0.55), 0.022, m.metal), p.rod(node(i, 1.15, 0.1), node(i + 1, 0.8, 0.55), 0.016, frame);
    for (const at of [node(i, 1.15, 0.1), node(i, 0.8, 0.55)]) p.add(new THREE.SphereGeometry(0.04, 12, 10), m.dark, at);
  }
  for (const [x, y, z, s] of nozzles) p.cyl(0.085, 0.085, 0.22, m.metal, [x - s * 0.03, y + 0.36, z]), p.cyl(0.05, 0.14, 0.2, new THREE.MeshStandardMaterial({ color: 0x6a5434, roughness: 0.35, metalness: 0.8 }), [x, y + 0.04, z], [0, 0, s * 0.12]);
  p.box(0.62, 0.06, 0.5, m.metal, [0, -0.3, -0.6]), p.rod([0, -0.05, -0.45], [0, -0.3, -0.6], 0.04, frame);
  for (let i = 0; i < 6; i++) { const at = [((i % 3) - 1) * 0.21, -0.345, -0.72 + (i > 2 ? 0.24 : 0)]; p.cyl(0.085, 0.085, 0.02, m.dark, at, [0, 0, 0], 28), p.add(new THREE.TorusGeometry(0.085, 0.01, 8, 28), m.gold, at, [Math.PI / 2, 0, 0]); }
  return { g, u, jets };
}

// (story times: the landing itself starts after what led to it)
const PRE = 14, DRIVE = 61;
export const skycrane = {
  id: "skycrane", watch: true, brisk: 2.2, runsOn: true, period: 142, exposure: 1,
  shots: [{ t: 3, len: 9 }, { t: 27.5, len: 9 }, { t: 39, len: 9 }, { t: 52, len: 11 }, { t: 70, len: 12 }],
  text: {
    de: { title: "Sieben Minuten Angst", story: [[0, "Warum zum Mars?", "Vor 3,5 Milliarden Jahren war der Krater Jezero ein See. Gab es damals Leben, steckt seine Spur vielleicht noch im Gestein."], [14, "Kurz vor dem Ziel", "Februar 2021. Mit 20.000 Kilometern in der Stunde stürzt Perseverance in die Marsluft. Helfen kann jetzt niemand."], [27, "Der Ruck", "Ein Fallschirm reißt auf. Im Muster steht versteckt: Wage Großes. Doch die Luft ist zu dünn, er allein reicht nicht."], [39, "Freier Fall", "Der Rover lässt den Schirm los und fällt. Dann zünden acht Raketen."], [51, "An drei Seilen", "Der Himmelskran bleibt in der Luft stehen und lässt eine Tonne Rover sanft herab."], [63, "Gelandet", "Der Kran fliegt davon. Elf Minuten braucht das Funksignal, dann bricht auf der Erde Jubel aus."], [75, "Jetzt fährst du", "Nimm den Kreis unten links. Die Felswand vor dir ist das alte Delta. Hier hat ein Fluss Schlamm in den See getragen."], [89, "Was er hier tut", "Er bohrt Stifte aus Stein, so dick wie Kreide, und verschließt sie in Röhrchen."], [101, "Der Fund", "2025 meldete die NASA Flecken in einem Stein, die von Mikroben stammen könnten. Sicher weiß man es erst im Labor."], [114, "Was folgt", "Ob und wann die Röhrchen zur Erde geholt werden, ist noch offen. Und eines Tages sollen Menschen hierher."], [127, "Abend auf dem Mars", "Der feine Staub streut das Licht anders als unsere Luft. Darum geht die Sonne hier blau unter."]] },
    en: { title: "Seven minutes of terror", story: [[0, "Why Mars?", "3.5 billion years ago Jezero crater was a lake. If there was life then, its trace may still be in the rock."], [14, "Close to the goal", "February 2021. At 20,000 kilometres an hour Perseverance plunges into the air of Mars. Nobody can help now."], [27, "The jolt", "A parachute snaps open. Hidden in its pattern: Dare mighty things. But the air is too thin, it is not enough."], [39, "Free fall", "The rover lets go of the parachute and drops. Then eight rockets fire."], [51, "On three ropes", "The sky crane stands still in the air and gently lowers a tonne of rover."], [63, "Down and safe", "The crane flies away. The radio signal takes eleven minutes, then cheers break out on the Earth."], [75, "Now you drive", "Use the circle at the lower left. The cliff ahead is the old delta. Here a river carried mud into the lake."], [89, "What it does here", "It drills sticks of rock as thick as chalk and seals them in tubes."], [101, "The find", "In 2025 NASA reported spots in a rock that microbes could have made. Only a laboratory can tell for sure."], [114, "What comes next", "Whether and when the tubes are brought to the Earth is still open. One day people are meant to come."], [127, "Evening on Mars", "The fine dust scatters light unlike our air. That is why the Sun sets blue here."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, random = rand(2021), noiseOf = sounds(quiet), sun = V(0.62, 0.5, 0.42).normalize();
    // --- high above: the planet from the edge of its air
    const high = new THREE.Group();
    scene.add(high);
    high.add(stars(phone ? 2500 : 4000, 3000));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(900, 160, 100), new THREE.MeshStandardMaterial({ map: load("mars.jpg"), roughness: 1 }));
    globe.position.set(-80, -978, -300), globe.rotation.set(0.5, 1.1, 0);
    const haze = new THREE.Mesh(new THREE.SphereGeometry(916, 128, 80), new THREE.ShaderMaterial({
      uniforms: { uSun: { value: sun } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform vec3 uSun; varying vec3 vN, vW; void main() { float e = -dot(normalize(vN), normalize(cameraPosition - vW)); gl_FragColor = vec4(vec3(0.85, 0.48, 0.3) * pow(max(e, 0.0) * 3.6, 2.0) * smoothstep(-0.2, 0.5, dot(normalize(vN), uSun)) * 0.55, 1.0);\n#include <colorspace_fragment>\n}",
    }));
    haze.position.copy(globe.position);
    high.add(globe, haze);
    // --- below: the floor of Jezero
    const low = new THREE.Group();
    scene.add(low);
    const sky = airSky({ low: 0xdcb890, mid: 0xc9a27c, top: 0x96735c, halo: 0xb8bcc4, sun, tight: 14, disc: 0.0034, clouds: 0.16 });
    const veils = iceClouds(), devils = billows(low, phone ? 210 : 390, { sun, sunColour: 0xffdcb8, sky: 0xd2ab88, below: 0x9a7050, fog: 0.0012, fogColour: 0xcfa884, soft: 1.7 });
    devils.all.forEach((o) => Object.assign(o, { q: random(), c: random(), e: random(), r: 0.78, g: 0.58, b: 0.4 }));
    low.add(sky, veils.mesh);
    const night_ = stars(phone ? 2200 : 3500, 1250), lamp_ = [];
    night_.traverse((o) => { if (o.material) (o.material.transparent = true), (o.renderOrder = -2); });
    night_.visible = false;
    low.add(night_);
    const dark = { uLow: 0x17161f, uMid: 0x0b0c15, uTop: 0x03040a, uHalo: 0x0a0e18 };
    let chosen = null, hour = 0, seat_ = 0;
    // the cameras while driving: following behind, on the tail looking ahead over the deck, on the tail looking back
    const CAMS = { de: ["Kamera: Verfolger", "Kamera: Deck", "Kamera: Heck, rückwärts"], en: ["Camera: follow", "Camera: deck", "Camera: rear"] };
    const MOUNT = [null, { from: [0, 2.75, 2.35], to: [0, 1.0, -3.2], tall: 78, wide: 62 }, { from: [0, 1.75, 2.1], to: [0, 0.1, 6.5], tall: 72, wide: 56 }];
    // how things look by day and at evening
    const shade = (a, b) => [new THREE.Color(a), new THREE.Color(b)], dusk = { uLow: shade(0xdcb890, 0x9b877e), uMid: shade(0xc9a27c, 0x76686a), uTop: shade(0x96735c, 0x40384a), uHalo: shade(0xb8bcc4, 0x5f9cf0) };
    const fogs = shade(0xcfa884, 0x84706c), lamps = shade(0xffecd8, 0xc4d4f0), west = V(-0.74, 0.25, -0.65).normalize(), lit = V(0, 0, 0), moonward = V(-0.3, 0.75, 0.55).normalize(), shade_ = new THREE.Color();
    const maps = surfaceMaps(SAND, 1100, phone ? 512 : 1024), rock = surfaceMaps({ ...SAND, stones: 250, pits: 10 }, 1, 512);
    const floorMesh = lived(ground(plain, maps, (x, z, y) => { const k = smooth(noise(x / 90, z / 90 + 20), 0.5, 0.7) * 0.26, u = smooth(y, 12, 26) * 0.12; return [1 + u - k, 1 + u * 0.7 - k, 1 - k * 0.9]; }, phone, 1700));
    low.add(floorMesh);
    low.add(beyond(floorMesh.material, phone));
    const gloss = floorMesh.material.envMapIntensity, coarse = floorMesh.material.roughness;
    // the height of the ground as it is drawn, so that wheels and stones sit on it and not above it
    const drawn = surfaceOf(floorMesh.geometry, phone ? 260 : 400);
    for (const o of [{ count: phone ? 700 : 1500, near: 3.4, far: 46, small: 0.03, big: 0.16, seed: 5 }, { count: phone ? 200 : 380, near: 64, far: 160, small: 0.2, big: 1.1, seed: 6 }]) low.add(stones(drawn, { ...o, color: 0x7c5e4a, sharp: true, maps: rock }));
    const fill = new THREE.HemisphereLight(0xe8c8a8, 0x6a4a36, 1.0), key = sunLight(scene, sun, 0xffecd8, 3.0, phone, 15);
    scene.add(fill);
    key.shadow.camera.far = 260, key.shadow.camera.updateProjectionMatrix();
    mirror(renderer, scene, 0xcaa480, 0x5a3c2a, sun);
    const stone = surfaceMaps({ base: [150, 112, 84], spread: 60, stones: 260, pits: 40, regolith: 120, cracks: 34, seed: 91 }, 1, phone ? 512 : 1024), { group: loose, solid } = rubble(drawn, stone, phone);
    low.add(deltaFront(drawn, stone, phone), loose);
    // --- what comes down
    const { g: shell, shield, cruise, HOT, CHAR } = aeroshell(), uFire = { uTime: { value: 0 }, uHot: { value: 0 }, uStage: { value: 0 }, uTint: { value: V(0.62, 0.55, 1.5) }, uNoise: { value: filmNoise() } };
    const fire = fireball(uFire, phone), blaze = new THREE.PointLight(0xff8a40, 0, 40, 1.4);
    fire.scale.setScalar(0.9), blaze.position.y = -2.4, shell.add(fire, blaze);
    scene.add(shell);
    // 21.5 m wide, on long lines, with the words sewn into its orange and white gores
    const canopy = parachute(21.5, 40, uFire.uTime, 5, true);
    scene.add(canopy);
    const lift = crane(), car = perseverance(scene), wheel = driving(scene, car, drawn, solid, sun, phone);
    scene.add(lift.g);
    const ropes = Array.from({ length: 4 }, (_, i) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(i < 3 ? 0.014 : 0.022, i < 3 ? 0.014 : 0.022, 1, 8), new THREE.MeshStandardMaterial({ color: i < 3 ? 0xe8e4d8 : 0x3a3a3c, roughness: 0.7 })); scene.add(r); return r; });
    const dust = billows(scene, phone ? 280 : 520, { sun, sunColour: 0xffd8b4, sky: 0xcaa482, below: 0x8a6448, fog: 0.004, fogColour: 0xcfa884, soft: 1.6 });
    dust.all.forEach((o) => Object.assign(o, { a: random() * 6.2832, q: random(), c: random(), e: random(), r: 0.66, g: 0.46, b: 0.32 }));
    const REAL = { open: 13.2, drop: 17.4, free: 24.6, light: 27.2, hover: 36.5, touch: 45.5, cut: 46.6 };
    const up = V(0, 1, 0), from = V(0, 0, 0), to = V(0, 0, 0), floor = drawn(0, 0);
    let story = 0, steered = 0, clock = 0, moment = 0, grain = 0;
    // sand thrown up by the six wheels as they meet the ground
    const spray = billows(scene, phone ? 320 : 600, { sun, sunColour: 0xffd8b4, sky: 0xb89070, below: 0x70503a, soft: 2.2, grain: 1.3 });
    spray.all.forEach((o) => Object.assign(o, { c: random(), e: random(), q: random(), a: random() * 6.2832, r: 0.62, g: 0.42, b: 0.28 }));
    // height (metres) and speed (km/h) as NASA gives them for this landing, by the clock of the scene
    const HEIGHT = [[3, 125000], [9, 35000], [13.2, 11000], [17.4, 9500], [24.6, 2100], [27.2, 1900], [36.5, 20], [45.5, 0]], SPEED = [[3, 19500], [9, 9000], [13.2, 1500], [17.4, 700], [24.6, 320], [27.2, 310], [36.5, 2.7], [45.5, 2.7]];
    const BEATS = [38.5, 39.6, 40.6, 41.5, 42.3, 43.0, 43.6, 44.1, 44.5, 44.9, 45.2];
    // the height of the falling thing over the floor: scaled down, the times shortened
    const tall_ = (t) => track(t, [[12, 1180], [13.2, 1080], [24.6, 520], [27.2, 330], [31, 120], [35, 30], [36.5, 21.5], [38, 20.5], [45.5, 7.62], [46.6, 7.6]]);
    return {
      bloom: [0.46, 0.5, 0.86],
      hush: (on) => noiseOf.hush(on),
      view: (lingo) => (story >= PRE + DRIVE ? CAMS[lingo === "en" ? "en" : "de"][seat_] : null),
      nextView: () => (seat_ = (seat_ + 1) % MOUNT.length),
      // once she is down, the time of day is the visitor's to choose: day, the blue sunset, night
      mood: (lingo) => (story >= PRE + 52 ? { label: lingo !== "en" ? (hour < 0.25 ? "Tag" : hour < 0.75 ? "Abend" : "Nacht") : hour < 0.25 ? "Day" : hour < 0.75 ? "Evening" : "Night", value: hour } : null),
      setMood: (v) => (chosen = v),
      readout(lingo) {
        if (moment < 3 || moment > 49) return "";
        const de = lingo !== "en", n = (v, d = 0) => v.toLocaleString(de ? "de-DE" : "en-GB", { maximumFractionDigits: d, minimumFractionDigits: d });
        if (moment >= 45.5) return de ? "Aufgesetzt\nJezero-Krater" : "Touchdown\nJezero crater";
        const h = track(moment, HEIGHT), v = track(moment, SPEED), far = h >= 1000 ? `${n(h / 1000, h < 10000 ? 1 : 0)} km` : `${n(h)} m`;
        const fast = `${n(v >= 100 ? Math.round(v / 10) * 10 : v, v < 10 ? 1 : 0)} km/h`;
        return `${de ? "Höhe " : "Height"} ≈ ${far}\n${de ? "Tempo" : "Speed "} ≈ ${fast}`;
      },
      // the dust that settles on the glass after the touchdown
      specks: () => ease(moment, 30, 40) * (1 - ease(moment, 50, 58)),
      // from the moment the words say so, the visitor has the wheel
      drivable: () => story >= PRE + DRIVE,
      drive(dt, ahead, side) {
        wheel.move(dt, ahead, side);
        if (ahead || side) steered = 1;
        clock += dt;
      },
      floor: (x, z) => (story >= 12 + PRE ? drawn(x, z) + 0.5 : null),
      watch(now, cam) {
        story = now;
        const real = now - PRE, t = real, tall = cam.aspect < 1, part = t < 12 ? 0 : 1;
        high.visible = part === 0, low.visible = part === 1;
        scene.fog = part ? (scene.fog ?? new THREE.FogExp2(0xcfa884, 0.00055)) : null;
        renderer.toneMappingExposure = 1;
        uFire.uTime.value = lift.u.uTime.value = now;
        let shake = 0;
        const inside = t < REAL.free;
        car.g.visible = lift.g.visible = !inside || (part === 1 && t > REAL.drop);
        // (inside the shell only the folded rover shows, from below)
        lift.g.visible = lift.g.visible && !inside && t < DRIVE - 3;
        shell.visible = t < REAL.free + 5, canopy.visible = part === 1 && t < REAL.free + 5;
        ropes.forEach((r) => (r.visible = false));
        fire.visible = false, cruise.visible = false;
        if (part === 0) {
          const hot = ease(t, 2.6, 7.5);
          uFire.uHot.value = hot * (0.94 + 0.06 * Math.sin(now * 43)) * (0.45 + 0.55 * ease(t, 4.5, 8)), uFire.uStage.value = ease(t, 4.5, 8);
          fire.visible = hot > 0.01, HOT.value = hot, CHAR.value = ease(t, 6, 12) * 0.7;
          blaze.intensity = hot * 90;
          key.position.copy(sun).multiplyScalar(90), key.target.position.set(0, 0, 0), key.intensity = 3.0, fill.intensity = 0.55;
          shell.position.set(0, 0, 0), shell.rotation.set(-0.42 + Math.sin(now * 0.8) * 0.02, 0.2, -1.05), shield.visible = true, shield.position.set(0, 0, 0);
          // the cruise stage flies with her until shortly before the air, then drifts off behind
          const off = Math.max(0, t + 2.5);
          cruise.visible = t < 3, cruise.position.set(0, off * off * 1.5, 0), cruise.rotation.y = off * 0.3;
          globe.rotation.y = 1.1 + t * 0.014;
          const back = V(0, 1, 0).applyEuler(shell.rotation), u = ease(t, -2, 14), a = 0.35 + u * 1.2 - (1 - ease(t, -PRE, 0)) * 0.9, d = (tall ? 20 : 14) - u * 5 + (1 - ease(t, -PRE, -3)) * 9;
          cam.position.set(Math.sin(a) * d, 1.6 + u * 1.4, Math.cos(a) * d);
          lens(cam, tall ? 58 : 46), (shake = hot * 0.12);
          const ahead = 1 - ease(t, -2, 3);
          cam.lookAt(tremble(now) * shake + back.x * 3 * (1 - ahead * 0.5), 1 + tremble(now + 3) * shake + back.y * 3 * (1 - ahead * 0.5), back.z * 3);
          dust.all.forEach((o) => (o.alpha = 0)), dust.done(cam);
        } else {
          const y = floor + tall_(Math.min(t, REAL.cut)), swing = Math.sin(now * 1.1) * 0.1 * (1 - ease(t, 20, 26)), drift = 160 * (1 - ease(t, 12, 34));
          key.intensity = 3.0, fill.intensity = 0.95, blaze.intensity = 0, HOT.value = 0, CHAR.value = 0.7;
          // the shell on its parachute
          const gone = Math.max(0, t - REAL.free);
          const open = ease(t, REAL.open, REAL.open + 0.55), pump = 1 + 0.09 * Math.sin((t - REAL.open) * 17) * Math.exp(-Math.max(0, t - REAL.open - 0.4) * 1.6);
          const sx = drift + gone * 9 + swing * 6, sy = y + gone * 15 + 4 * ease(gone, 0, 0.8);
          shell.position.set(sx, sy, 0), shell.rotation.set(swing * 0.8, now * 0.1, swing);
          canopy.userData.open.value = Math.max(0, open);
          canopy.position.set(sx, sy + 2.9, 0), canopy.rotation.set(swing * 0.5 - 0.02, 0, swing * 1.2);
          canopy.scale.set(Math.max(0.03, open * pump), Math.max(0.05, ease(t, REAL.open - 0.7, REAL.open)), Math.max(0.03, open * (2 - pump)));
          const off = Math.max(0, t - REAL.drop);
          shield.visible = t < REAL.drop + 6;
          shield.position.set(-off * 1.5, -off * off * 3.2, off * 0.8), shield.rotation.set(off * 0.3, 0, off * 0.22);
          // rover and crane: folded in the shell, then on their own, then on the ropes
          const down = ease(t, REAL.hover + 1.2, REAL.touch - 1.2) * 6.4, cut = Math.max(0, t - REAL.cut), touched = t >= REAL.touch;
          const lean = Math.sin(ease(t, REAL.free, REAL.free + 1.6) * 3.14) * -0.5 + Math.sin(now * 1.7) * 0.02;
          lift.g.position.set(inside ? sx : drift, inside ? sy + 1.35 : y - 1.2 + 0, 0);
          const gone_ = cut * cut / (cut + 3);
          if (cut > 0) lift.g.position.add(V(-gone_ * 2.4, gone_ * 3.6, -gone_ * 1.5));
          lift.g.rotation.set(inside ? swing * 0.8 : Math.sin(now * 1.3) * 0.015, 0.6, inside ? swing : lean + ease(cut, 0.3, 4.5) * 0.45);
          const hang = touched ? floor : lift.g.position.y - 1.95 - down;
          // once she may be driven she is where the driver left her
          if (t < DRIVE) {
            car.g.position.set(lift.g.position.x, Math.max(floor, hang), lift.g.position.z);
            if (cut > 0) car.g.position.set(0, floor, 0);
            car.g.rotation.set(0, 0.6 + (touched ? 0 : Math.sin(now * 0.9) * 0.05 * ease(down, 0, 3)), down > 0 && !touched ? Math.sin(now * 1.4) * 0.018 : 0);
          }
          // folded away, rover and stage sit drawn together inside the shell, nothing reaching over its rim. They fall
          // out as one, the rover always under its stage, and open up on the way
          const open_ = ease(t, REAL.free, REAL.free + 1.3), size = 0.64 + 0.36 * open_;
          car.g.scale.setScalar(size), lift.g.scale.setScalar(size);
          if (open_ < 1) {
            const nest = inside ? V(0, 0.55, 0).applyEuler(shell.rotation).add(shell.position) : V(drift + swing * 6, y + 0.55, 0);
            car.g.position.lerpVectors(nest, car.g.position, open_);
            lift.g.position.lerpVectors(V(nest.x, nest.y + 1.95 * size, nest.z), lift.g.position, open_);
            if (inside) car.g.rotation.set(shell.rotation.x, 0.6, shell.rotation.z);
          }
          // the wheels swing down on the ropes
          const wheels = ease(t, REAL.hover + 2.5, REAL.hover + 4.2);
          car.wheels.forEach((w) => (w.position.y = (w.userData.rest ?? 0.3) + (1 - wheels) * 0.42));
          if (!inside && cut === 0 && down > 0.05) ropes.forEach((r, i) => {
            from.set([-0.5, 0.5, 0, 0.12][i], -0.05, [-0.4, -0.4, 0.5, 0.1][i]).applyEuler(lift.g.rotation).add(lift.g.position);
            to.set([-0.7, 0.7, 0, 0.3][i], 1.32, [-0.6, -0.6, 0.85, 0.2][i]).applyEuler(car.g.rotation).add(car.g.position);
            r.visible = true, r.position.copy(from).lerp(to, 0.5), r.scale.set(1, from.distanceTo(to), 1), r.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
          });
          const burn = ease(t, REAL.light, REAL.light + 0.25) * (0.85 + 0.15 * Math.sin(now * 53));
          lift.u.uPower.value = burn * (t >= 27 && t < 29.4 ? 0.5 : 1);
          lift.jets.forEach(({ jet, outer }) => ((jet.visible = burn > 0.01 && (outer || t < REAL.hover)), (jet.scale.y = 0.85 + 0.2 * Math.sin(now * 61 + jet.position.x * 9))));
          // the storm under the jets
          // the rockets reach the ground long before she is down
          const near = ease(t, 25.5, 30.5) * (1 - ease(t, REAL.cut + 1.5, REAL.cut + 9)), centre = cut > 0 ? lift.g.position : car.g.position, above = 1 - ease(t, 32, 34);
          let n_ = 0;
          for (const o of dust.all) {
            // two of five roll out far and wide, the rest boil close round the place
            const wide = n_++ % 5 < 2, k = (o.q + now * (0.14 + o.c * 0.16)) % 1, r = (wide ? 9 + k * (46 + o.e * 60) : 3.5 + k * (20 + o.e * 26)), lane = o.a + Math.sin(o.c * 40) * 0.15;
            o.x = Math.cos(lane) * r + centre.x * 0.2, o.z = Math.sin(lane) * r + centre.z * 0.2;
            o.size = (wide ? 3 + k * (9 + o.c * 9) : 1.1 + k * (5 + o.c * 5)) * (1 + above * 1.3), o.y = plain(o.x, o.z) + o.size * 0.32 + k * k * o.e * (wide ? 9 : 6);
            // the side towards the lens stays a little more open
            const veil = Math.max(0, Math.cos(lane - 1.05)) * (1 - above);
            o.alpha = near * Math.sin(k * 3.14) * (wide ? 0.55 : 0.8) * (1 - veil * 0.72);
          }
          dust.done(cam);
          moment = t;
          const kick = (t - REAL.touch) / 1.5;
          let j_ = 0;
          for (const o of spray.all) {
            const i = j_++ % 6, lx = i < 3 ? -1.12 : 1.12, lz = [-1.1, 0.1, 1.15][i % 3], k = Math.min(1, Math.max(0, kick * (0.8 + o.q * 0.5)));
            const wx = lx * Math.cos(0.6) + lz * Math.sin(0.6), wz = -lx * Math.sin(0.6) + lz * Math.cos(0.6), out = k * (0.25 + o.c * 1.7);
            o.x = wx + Math.cos(o.a) * out, o.z = wz + Math.sin(o.a) * out, o.y = floor + 0.08 + Math.sin(k * 3.14) * o.e * 0.85;
            // mostly small grains that fly apart, a few faint puffs of fine dust between them
            const puff = j_ % 11 === 0;
            o.size = puff ? 0.12 + k * 0.6 : 0.014 + o.c * o.c * 0.04, o.alpha = kick > 0 && k < 1 ? (1 - k) * (puff ? 0.3 : 0.95) : 0;
          }
          spray.done(cam);
          // hours go by while we drive: evening falls, and round the low Sun the fine dust turns the light blue
          // (left alone, the day runs into evening by itself; 0 is day, a half the sunset, 1 the night)
          if (now < PRE + 40) chosen = null;
          hour = chosen ?? ease(now, 108, 134) * 0.5;
          const eve = Math.min(1, hour * 2), night = Math.max(0, hour * 2 - 1);
          lit.copy(sun).lerp(west, eve).lerp(moonward, night).normalize();
          for (const [name, [day, evening]] of Object.entries(dusk)) sky.material.uniforms[name].value.copy(day).lerp(evening, eve).lerp(shade_.set(dark[name]), night);
          sky.material.uniforms.uSun.value.copy(lit), (sky.material.uniforms.uTight.value = 14 - 9 * eve), (sky.material.uniforms.uDisc.value = night > 0.25 ? 0 : 0.0034 + 0.004 * eve);
          scene.fog.color.copy(fogs[0]).lerp(fogs[1], eve).lerp(shade_.set(0x0e0f18), night), key.color.copy(lamps[0]).lerp(lamps[1], eve).lerp(shade_.set(0x8ea6e0), night);
          key.intensity = (3.0 - 1.4 * eve) * (1 - night) + 0.42 * night, fill.intensity = (0.95 - 0.1 * eve) * (1 - night) + 0.3 * night;
          night_.visible = night > 0.01, night_.position.copy(car.g.position).setY(0);
          night_.traverse((o) => { if (o.material) o.material.opacity = night; });
          // the polished parts stop mirroring a day sky that is no longer there
          for (const root of [car.g, low]) root.traverse((o) => { if (o.isMesh && o.material !== floorMesh.material && o.material.envMapIntensity !== undefined) o.material.envMapIntensity = (o.material.userData.shine ??= o.material.envMapIntensity) * (1 - 0.3 * eve) * (1 - 0.92 * night); });
          floorMesh.material.envMapIntensity = gloss * (1 - 0.85 * eve) * (1 - night), floorMesh.material.roughness = coarse + eve * 0.6;
          // a low Sun would draw every small wave as a stripe, which looks like water
          floorMesh.material.normalScale.setScalar(1 - 0.8 * eve), floorMesh.material.userData.relief && (floorMesh.material.userData.relief.value = 1 - 0.92 * eve);
          veils.uniforms.uTime.value = sky.material.uniforms.uTime.value = now, veils.uniforms.uTone.value.setRGB(0.95 - 0.35 * eve, 0.9 - 0.25 * eve, 0.86).multiplyScalar(1 - 0.88 * night);
          // dust devils: slow, slender columns that wander over the flat in front of the delta, well in sight
          let k_ = 0;
          const each = devils.all.length / 3, // (dust devils are born of the warm ground: at evening they die down)
          spin = ease(t, 52, 66) * (1 - Math.min(1, hour * 2.4));
          for (const o of devils.all) {
            const n = Math.min(2, Math.floor(k_++ / each)), [dx, dz, tall, wide] = [[-40, -29, 24, 2.2], [-15, -52, 34, 3], [-78, 8, 40, 4]][n];
            const k = (o.q + now * (0.028 + o.c * 0.008)) % 1, turn = o.e * 6.2832 + now * (0.9 - k * 0.35), r = wide * (0.16 + k * k * 0.75) * (0.55 + o.c * 0.45);
            const x = dx + Math.sin(now * 0.04 + n * 2) * 6, z = dz + Math.cos(now * 0.033 + n) * 6;
            o.x = x + Math.cos(turn) * r + (Math.sin(k * 2.4 + n + now * 0.16) - Math.sin(n + now * 0.16)) * wide * 0.8, o.z = z + Math.sin(turn) * r, o.y = plain(x, z) + 0.2 + k * tall;
            // a devil the rover drives into thins away instead of filling the glass
            const clear = ease(Math.hypot(x - car.g.position.x, z - car.g.position.z), 9, 22);
            o.size = wide * (0.3 + k * 0.5), o.alpha = spin * clear * 0.11 * (1 - k * 0.8) * Math.min(1, k * 14 + 0.3) * Math.min(1, (1 - k) * 6);
          }
          devils.done(cam);
          key.position.copy(lit).multiplyScalar(120).add(car.g.position), key.target.position.copy(car.g.position), key.target.updateMatrixWorld();
          wheel.puff(Math.min(0.05, clock), cam), (clock = 0);
          // where we watch from
          let eye, aim, fov;
          if (t < 20.5) {
            // from below the shell: the canopy bursts open above us
            const u = ease(t, 12, 20.5), s = shell.position;
            eye = V(s.x + (tall ? 15 : 13) + u * 5, s.y - 9 + u * 40, (tall ? 31 : 25) + u * 16), aim = V(s.x, s.y + 21 - u * 10, 0), (fov = tall ? 84 : 70);
            shake = Math.exp(-Math.max(0, t - REAL.open) * 1.1) * (t > REAL.open ? 1.1 : 0.12);
          } else if (t < 33) {
            // from above: the ground rushes up
            const u = ease(t, 20.5, 33), s = lift.g.position;
            eye = V(s.x + 5.5 - u * 1.5, s.y + 8.5 - u * 6, 8.5 - u * 1.5), aim = V(s.x - 1.5, s.y - 3 - (1 - u) * 5, -3), (fov = tall ? 72 : 58);
            shake = t > REAL.light ? 0.09 : 0.03;
          } else {
            // from the ground, low between the stones
            const u = ease(t, 33, 47), a = 0.62 + u * 0.32 + Math.max(0, t - 47) * 0.012, d = (tall ? 17 : 15) - u * 5.5, s = cut > 0 ? V(0, floor, 0) : lift.g.position;
            eye = V(Math.sin(a) * d, 0, Math.cos(a) * d), eye.y = plain(eye.x, eye.z) + 1.1;
            aim = V(s.x * 0.8, cut > 0 ? floor + 4.8 - 3.2 * ease(cut, 1.5, 9) : (s.y + car.g.position.y) / 2 + 0.6, s.z * 0.8), (fov = (tall ? 66 : 54) - (tall ? 34 : 28) * (1 - ease(t, 34, 39)));
            shake = near * 0.05;
          }
          // close-ups: the canopy bursting, the heat shield falling away, the rockets lighting
          if (t >= 13.05 && t < 15.8) {
            const u = (t - 13.05) / 2.75, s = shell.position;
            eye = V(s.x + 9 - u * 2, s.y + 24, 27 - u * 4), aim = V(s.x, s.y + 40, 0), (fov = tall ? 68 : 50), (shake = Math.max(shake, t > REAL.open ? 0.5 * Math.exp(-(t - REAL.open) * 1.3) : 0));
          } else if (t >= 17.3 && t < 19.8) {
            const off = Math.max(0, t - REAL.drop), s = shell.position;
            eye = V(s.x + 8, s.y - 12, 11), aim = V(s.x - off * 0.8, s.y - off * off * 1.5, off * 0.4), (fov = tall ? 62 : 46), (shake = 0.08);
          } else if (t >= 27 && t < 29.4) {
            const u = (t - 27) / 2.4, s = lift.g.position;
            eye = V(s.x + 4.2 - u * 0.6, s.y - 1.8, 4.8 - u * 0.5), aim = V(s.x, s.y - 0.1, 0), (fov = tall ? 60 : 44), (shake = t > REAL.light ? 0.05 : 0);
          }
          // behind the rover as it is driven; the eye glides there from the stones
          const behind = ease(t, DRIVE - 6, DRIVE);
          if (behind > 0) {
            const at = car.g.position, h = wheel.heading, back_ = tall ? 9.5 : 7.5;
            const seat = V(at.x + Math.sin(h) * back_, 0, at.z + Math.cos(h) * back_);
            seat.y = Math.max(drawn(seat.x, seat.z) + 1, at.y + 3.1);
            eye.lerp(seat, behind);
            aim.lerp(V(at.x - Math.sin(h) * 4, at.y + 1.3, at.z - Math.cos(h) * 4), behind);
            fov += ((tall ? 70 : 56) - fov) * behind, shake *= 1 - behind;
          }
          // a camera bolted to the rover goes wherever it goes: cut to it, never fly through the body
          const mount = t >= DRIVE ? MOUNT[seat_] : null;
          if (mount) {
            car.g.updateMatrixWorld();
            eye = car.g.localToWorld(V(...mount.from)), aim = car.g.localToWorld(V(...mount.to)), (fov = tall ? mount.tall : mount.wide), (shake = 0);
          }
          cam.position.copy(eye), lens(cam, fov);
          cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 5) * shake, aim.z);
        }
        const wind = part === 0 ? ease(t, 3, 9) : 0, jets = part ? lift.u.uPower.value * (1 - ease(t, REAL.cut + 1, REAL.cut + 6)) : 0;
        const motor = story >= PRE + DRIVE ? Math.min(1, Math.abs(wheel.speed) / 2.6) : 0;
        // (the rockets crackle; on the ground only the thin wind of Mars is left, in gusts)
        const gust = part && real > 50 ? 0.5 + 0.5 * Math.sin(now * 0.43) * Math.sin(now * 0.17 + 1) : 0;
        noiseOf.rumble(wind * 0.4 + jets * (0.42 + tremble(now, 0.4) * 0.12) + motor * 0.12, 120), noiseOf.hiss(wind * 0.25 + jets * 0.35 + (part ? 0.05 + gust * 0.16 : 0), real > 50 ? 380 + gust * 260 : 900);
        // music: tense and low while she falls, opening into the major key when the wheels are down, once more at evening
        const score = track(real, [[10, 0], [18, 0.45], [38, 0.75], [44, 1], [49, 1], [58, 0.5], [70, 0], [108, 0], [124, 0.45], [140, 0.25]]);
        noiseOf.music(score, t < REAL.touch ? [73.4, 110, 146.8, 174.6] : [73.4, 146.8, 185, 220]);
        BEATS.forEach((at, i) => noiseOf.hit("beat" + i, t, at, { volume: 0.35 + i * 0.03, pitch: 55, long: 0.28 }));
        [14.1, 14.6, 15.3, 16.2].forEach((at, i) => noiseOf.hit("flap" + i, t, at, { volume: 0.4 - i * 0.07, pitch: 190, long: 0.3, sharp: 900 }));
        if (motor > 0.15 && Math.floor(now * 9) !== grain) (grain = Math.floor(now * 9)), noiseOf.blip(0.05 + motor * 0.09 * Math.random(), 500 + Math.random() * 1600, 0.09);
        noiseOf.hit("snap", t, REAL.open + 0.35, { volume: 0.95, pitch: 120, long: 1.1, sharp: 2400 });
        noiseOf.hit("drop", t, REAL.drop, { volume: 0.4, pitch: 260, long: 0.5, sharp: 1500 });
        noiseOf.hit("free", t, REAL.free, { volume: 0.5, pitch: 300, long: 0.4, sharp: 2600 });
        noiseOf.hit("light", t, REAL.light, { volume: 0.9, pitch: 90, long: 1.6, sharp: 1200 });
        noiseOf.hit("touch", t, REAL.touch, { volume: 0.4, pitch: 140, long: 0.4, sharp: 700 });
        noiseOf.hit("cut", t, REAL.cut, { volume: 0.45, pitch: 700, long: 0.2, sharp: 4000 });
      },
      dispose: () => noiseOf.stop(),
    };
  },
};

// ---- the great flood
// the walls: layer on layer of old mud and lava, hard ones that stand out and soft ones washed back
function layered(mesh) {
  const before = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    shader.uniforms.uTable = { value: filmNoise() };
    // the noise is read from a table here: the walls ask for it dozens of times in every pixel
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `uniform sampler2D uTable;
      float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uTable, (i + f + 0.5) / 256.0, 0.0).r; }
      float bed(vec3 p) { float y = p.y + (soft2(p.xz * 0.035) - 0.5) * 7.0 + (soft2(p.xz * 0.3) - 0.5) * 0.7; return soft2(vec2(y * 0.42, 3.0)) * 0.55 + soft2(vec2(y * 1.5, 9.0)) * 0.3 + soft2(vec2(y * 5.0, 21.0)) * 0.15; }
      float chunk1(vec2 a) { return soft2(a * vec2(0.4, 0.3)) * 0.5 + soft2(a * vec2(1.7, 1.4)) * 0.32 + soft2(a * vec2(6.0, 5.4)) * 0.18; }
      float chunk(vec3 p) { vec3 fn = abs(normalize((vec4(vNormal, 0.0) * viewMatrix).xyz)); return mix(chunk1(p.xy), chunk1(p.zy), smoothstep(-0.25, 0.25, fn.x - fn.z)); }
      void main() {`)
      .replace("#include <roughnessmap_fragment>", `vec3 smoothN = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz); float wall = (1.0 - smoothstep(0.55, 0.9, abs(smoothN.y))) * smoothstep(-1.0, -5.0, vLand.y), beds = bed(vLand), lumps = chunk(vLand);
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.5, 0.48, 0.5), vec3(1.34, 1.24, 1.1), smoothstep(0.28, 0.72, beds)) * (0.6 + 0.8 * lumps), wall);
        #include <roughnessmap_fragment>`)
      .replace("#include <emissivemap_fragment>", `if (wall > 0.0) { float e = 0.06 + length(vViewPosition) * 0.0016, h0 = beds * 1.3 + lumps * 1.5; vec3 ax = vLand + vec3(e, 0.0, 0.0), ay = vLand + vec3(0.0, e, 0.0), az = vLand + vec3(0.0, 0.0, e);
          vec3 push = vec3(bed(ax) * 1.3 + chunk(ax) * 1.5, bed(ay) * 1.3 + chunk(ay) * 1.5, bed(az) * 1.3 + chunk(az) * 1.5) / e - h0 / e; push -= smoothN * dot(push, smoothN); push *= min(1.0, 1.2 / (length(push) + 1e-4));
          normal = normalize(normal - (viewMatrix * vec4(push, 0.0)).xyz * wall * 0.75); }
        #include <emissivemap_fragment>`);
  };
  return mesh;
}
// grit and crumbs at our feet, as on the floor of the crater
function gritty(mesh, wet) {
  const before = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    shader.uniforms.uWet = wet;
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform vec2 uWet;\nvoid main() {").replace("#include <roughnessmap_fragment>", `float underfoot = 1.0 - smoothstep(9.0, 30.0, length(vViewPosition));
      float grit = soft2(vLand.xz * 17.0) * 0.6 + soft2(vLand.xz * 41.0) * 0.4;
      diffuseColor.rgb *= mix(1.0, (0.64 + 0.72 * grit) * (0.82 + 0.36 * soft2(vLand.xz * 3.1 + 7.0)), underfoot * step(-4.0, vLand.y));
      diffuseColor.rgb *= 0.86 + 0.28 * soft2(vLand.xz * 0.055 + 3.0);
      // the rock the flood has reached is dark and wet, with an uneven edge
      float soaked = smoothstep(4.0, -14.0, vLand.z - uWet.x) * smoothstep(5.0, -3.0, vLand.y - uWet.y - soft2(vLand.xz * 0.21) * 9.0 - soft2(vLand.xz * 1.3) * 2.0);
      diffuseColor.rgb *= 1.0 - 0.5 * soaked;
      #include <roughnessmap_fragment>
      roughnessFactor *= 1.0 - 0.45 * soaked;`);
  };
  return mesh;
}
const HALF = 44, BED = -58;
// the canyon comes out of the distance ahead, runs straight at us and goes by on both sides
const mid = (z) => 84 * smooth(-z, 40, 360) - 70 * smooth(-z, 420, 900) + Math.sin(z / 90) * 7 + 150 * smooth(z, 170, 560) - 120 * smooth(z, 620, 1000);
const gorgeWall = (x, z) => Math.abs(x - mid(z)) + (noise(z / 34, x / 40 + 3) - 0.5) * 26 + (noise(z / 9, x / 11) - 0.5) * 8 - 12 * Math.exp(-((z / 70) ** 2));
// what the river of an older time left standing in the bed: the tower on which we stand, and two stumps before it. The flood
// breaks on them (z, how far from the middle, radius, height)
const TOWER = { z: 0, l: 0, r: 11, h: 58 };
const STACKS = [{ z: -152, l: -17, r: 11, h: 47 }, { z: -204, l: 21, r: 9, h: 49 }];
const cut_ = (x, z) => tower_(x, z, bare_(x, z));
// the canyon without the tower
const bare_ = (x, z) => {
  const y = open_(x, z);
  for (const s of STACKS) {
    const down = z - s.z;
    if (Math.abs(down) > 40) continue;
    const d = Math.hypot(x - mid(s.z) - s.l, down > 0 ? down * 0.62 : down) + (noise(x / 6 + 4, z / 6) - 0.5) * 6 + (noise(x / 2.2, z / 2.2 + 8) - 0.5) * 1.6, k = 1 - smooth(d, s.r * 0.5, s.r * 1.35);
    const steps = Math.floor(k * 5) / 5 + smooth((k * 5) % 1, 0.25, 1) / 5;
    if (k > 0) return Math.max(y, BED - 3 + (s.h + 3) * steps);
  }
  return y;
};
const tower_ = (x, z, y) => {
  const out = Math.hypot(x, z > 0 ? z * 0.8 : z);
  if (out < 22) {
    // sheer walls in five storeys, and on top just room enough to stand
    const d = out + ((noise(x / 5 + 2, z / 5 + 9) - 0.5) * 4.4 + (noise(x / 1.7, z / 1.7 + 8) - 0.5) * 1.3 + (noise(x / 0.55 + 3, z / 0.55) - 0.5) * 0.5) * smooth(out, 2.4, 7), k = 1 - smooth(d, 3.6, 13.5), steps = Math.floor(k * 5) / 5 + smooth((k * 5) % 1, 0.2, 1) / 5;
    const top = ((noise(x / 1.9 + 5, z / 1.9) - 0.5) * 0.5 + (noise(x / 0.7, z / 0.7 + 3) - 0.5) * 0.14 + (noise(x / 0.24, z / 0.24 + 6) - 0.5) * 0.05) * smooth(k, 0.7, 1);
    if (k > 0) return Math.max(y, BED - 3 + (TOWER.h + 3) * steps + top);
  }
  return y;
};
// a round net, close at the middle, with everything the land has: so the same picture lies on it
function butte(land, tint, phone) {
  const rings = phone ? 110 : 190, round = phone ? 170 : 300, at = [], uv = [], colour = [], index = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= round; i++) {
    const a = (i / round) * Math.PI * 2, r = 24 * (0.35 * (j / rings) + 0.65 * (j / rings) ** 2) + 0.001, x = Math.cos(a) * r, z = Math.sin(a) * r, y = cut_(x, z), t = tint(x, z, y);
    const patch = 0.82 + noise(x / 6, z / 6) * 0.24 + noise(x / 31, z / 31) * 0.24 - 0.06;
    at.push(x, y - 0.35 * smooth(r, 20, 23), z), uv.push(x / 2000, -z / 2000), colour.push(patch * t[0], patch * t[1], patch * t[2]);
    if (i < round && j < rings) { const n = j * (round + 1) + i; index.push(n, n + 1, n + round + 1, n + 1, n + round + 2, n + round + 1); }
  }
  const net = new THREE.BufferGeometry();
  net.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), net.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), net.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)), net.setIndex(index), net.computeVertexNormals();
  const mesh = new THREE.Mesh(net, land.material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const open_ = (x, z) => {
  const wall = smooth(gorgeWall(x, z), HALF - 12, HALF + 26), steps = Math.floor(wall * 6) / 6 + smooth((wall * 6) % 1, 0.3, 1) / 6;
  const bed = BED + (noise(x / 14, z / 14) - 0.5) * 7, top = (noise(x / 80 + 9, z / 80) - 0.5) * 16 * smooth(Math.hypot(x, z), 12, 90) + (noise(x / 13, z / 13) - 0.5) * 1.6 + (noise(x / 3, z / 3) - 0.5) * 0.22;
  return bed + (top - bed) * steps;
};

export const marsflood = {
  id: "marsflood", watch: true, brisk: 2.2, runsOn: true, period: 70, exposure: 1.02,
  shots: [{ t: 1.5, len: 9 }, { t: 14, len: 8 }, { t: 28, len: 10 }, { t: 40, len: 16 }],
  text: {
    de: { title: "Die Riesenflut auf dem Mars", story: [[0, "Der Mars vor Milliarden Jahren", "Ein trockener Canyon. Kein Wind, kein Laut. Dann fangen die ersten Steine an zu zittern."], [12, "Am Horizont", "Tief unter dem Boden stand Wasser unter Druck. Jetzt bricht es aus und kommt als Wand aus Wasser und Schlamm."], [26, "Die Welle", "So schnell wie ein Auto, voller Schlamm und Felsen, groß wie Häuser."], [40, "Stärker als alles auf der Erde", "Manche Forscher schätzen: bis zu hundertmal so stark wie jede bekannte Flut bei uns."], [52, "Dann wurde es still", "Der Mars trocknete aus und wurde kalt. Doch die Täler dieser Fluten sieht man noch heute aus dem All."]] },
    en: { title: "The giant flood on Mars", story: [[0, "Mars, billions of years ago", "A dry canyon. No wind, not a sound. Then the first stones begin to tremble."], [12, "On the horizon", "Deep under the ground, water stood under pressure. Now it bursts out and comes as a wall of water and mud."], [26, "The wave", "As fast as a car, full of mud and rocks as big as houses."], [40, "Stronger than anything on the Earth", "Some researchers estimate: up to a hundred times as strong as any flood known here."], [52, "Then all was still", "Mars dried out and grew cold. Yet the valleys of these floods can still be seen from space today."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, random = rand(36), noiseOf = sounds(quiet), sun = V(-0.5, 0.36, -0.62).normalize();
    const sky = airSky({ low: 0xe0bc96, mid: 0xb89a84, top: 0x5e6070, halo: 0xfff0d8, sun, tight: 16, disc: 0.0075, clouds: 0.5 });
    const veils = iceClouds();
    scene.add(sky, veils.mesh);
    scene.fog = new THREE.FogExp2(0xd2ae8c, 0.0008);
    const fill = new THREE.HemisphereLight(0xe6ccb4, 0x5c4030, 1.0);
    scene.add(fill);
    // as the flood comes near, the spray and dust it throws up darken the whole sky
    const shade = (a, b) => [new THREE.Color(a), new THREE.Color(b)], gloom = { uLow: shade(0xe0bc96, 0x8a6650), uMid: shade(0xb89a84, 0x5c473e), uTop: shade(0x5e6070, 0x2c2a33), uHalo: shade(0xfff0d8, 0xd88a50) }, haze = shade(0xd2ae8c, 0x8c6a54);
    const key = sunLight(scene, sun, 0xffe6c8, 3.5, phone, 40);
    const CLAY = { ...SAND, base: [150, 98, 68] }, maps = surfaceMaps(CLAY, 640, phone ? 512 : 1024), rock = surfaceMaps({ ...CLAY, stones: 250, pits: 10 }, 1, 512);
    // the Sun stands still and so do the shadows: they are drawn once
    key.shadow.autoUpdate = false, key.shadow.needsUpdate = true;
    const layers = (x, z, y) => (y < BED + 5 ? [0.82, 0.8, 0.8] : [1, 1, 1]);
    const wet = { value: new THREE.Vector2(-900, BED) }, land_ = gritty(layered(ground(bare_, maps, layers, phone, 1000)), wet);
    // first only the depths of the land, then the water, then the land itself: so no rock is reckoned that is hidden behind the
    // tower or under the flood
    const depths = new THREE.Mesh(land_.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
    depths.renderOrder = -3, scene.add(depths);
    const tower = butte(land_, layers, phone), behind = new THREE.Mesh(tower.geometry, depths.material);
    behind.renderOrder = -3, scene.add(tower, behind);
    scene.add(land_, beyond(land_.material, phone, { height: cut_, from: 930, to: 3000, at_: 1750, wide: 300, key: "flood-beyond", mesas: MESAS }));
    scene.add(stones(cut_, { count: phone ? 160 : 300, near: 1.1, far: 4.6, small: 0.015, big: 0.16, color: 0x7e5a46, sharp: true, seed: 7, maps: rock }));
    scene.add(stones(bare_, { count: phone ? 260 : 520, near: 34, far: 210, small: 0.3, big: 2.6, color: 0x7e5a46, sharp: true, jagged: true, seed: 8, maps: rock }));
    mirror(renderer, scene, 0xd2b090, 0x54382a, sun);
    // the water and the rocks in it: see torrent.js
    let loud = 0;
    const river = torrent({ scene, phone, height: cut_, open: open_, mid, bed: BED, sun, rock, stacks: [TOWER, ...STACKS], onKnock: (power, x, y, z) => (loud = Math.max(loud, power * ease(Math.hypot(x, z), 420, 60))) }), flow = river.uniforms;
    const mist = billows(scene, phone ? 180 : 240, { sun, sunColour: 0xfff0e0, sky: 0xd6c6b8, below: 0x9a8272, fog: 0.0010, fogColour: 0xd2ae8c, soft: 2.7, grain: 2.1, flat: 0.75 });
    mist.all.forEach((o) => Object.assign(o, { u: random() * 2 - 1, q: random(), c: random(), e: random() }));
    // pebbles on our ledge: they dance before anything can be seen
    const pebble = new THREE.MeshStandardMaterial({ map: rock.map, color: 0xd8bca6, roughness: 0.95, flatShading: true });
    const pebbles = Array.from({ length: phone ? 60 : 90 }, () => {
      const shape = new THREE.IcosahedronGeometry(1, 3), p = shape.attributes.position, k = random() * 90;
      for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), q = 0.5 + noise(v.x * 1.5 + k, v.y * 1.5 + v.z * 1.2) * 0.8 + noise(v.z * 4 + k, v.x * 4 - v.y * 3) * 0.24; p.setXYZ(j, v.x * q, v.y * q * 0.8, v.z * q); }
      shape.computeVertexNormals();
      const mesh = new THREE.Mesh(shape, pebble), a = random() * 6.28, d = 0.4 + random() * 3.4, s = 0.012 + random() ** 2 * 0.045;
      mesh.scale.set(s * 1.3, s, s), mesh.castShadow = true, mesh.rotation.set(random() * 3, random() * 3, 0);
      const x = Math.cos(a) * d * 0.5 - 0.3, z = Math.sin(a) * d * 0.36 - 2.4;
      mesh.position.set(x, cut_(x, z) + s * 0.3, z), scene.add(mesh);
      return { mesh, y: cut_(x, z) + s * 0.3, seed: random() * 9 };
    });
    // spray torn off the crest and flung ahead of the wall
    const spray = billows(scene, phone ? 220 : 320, { sun, sunColour: 0xfff0e0, sky: 0xd6c6b8, below: 0x9a8272, fog: 0.0008, fogColour: 0xd2ae8c, soft: 2.0, grain: 1.3 });
    spray.all.forEach((o) => Object.assign(o, { u: random() * 2 - 1, q: random(), c: random(), e: random(), r: 0.97, g: 0.92, b: 0.86 }));
    // where the wall breaks on our tower it goes up as one great cloud of spray, on both sides, and drifts away with the stream
    const burst = billows(scene, phone ? 80 : 140, { sun, sunColour: 0xfff0e0, sky: 0xd2c2b4, below: 0x8c7462, fog: 0.0008, fogColour: 0xd2ae8c, soft: 2.8, grain: 2.1, flat: 0.8 });
    burst.all.forEach((o, i) => Object.assign(o, { way: i % 2 ? 1 : -1, q: random(), c: random(), e: random(), h: random() }));
    // and the great brown cloud that rides above it, seen long before the water
    const cloud = billows(scene, phone ? 70 : 130, { sun, sunColour: 0xffc890, sky: 0x8a6a58, below: 0x3a241a, fog: 0.0009, fogColour: 0xb08a70, soft: 1.8 });
    cloud.all.forEach((o) => Object.assign(o, { u: random() * 2 - 1, q: random(), c: random(), e: random(), r: 0.52, g: 0.36, b: 0.26 }));
    // the edge of the cliff in front of us breaks away as the water passes
    const chunks = Array.from({ length: phone ? 26 : 46 }, (_, i) => {
      const shape = new THREE.IcosahedronGeometry(1, 2), p = shape.attributes.position, k = random() * 90;
      for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), q = 0.6 + noise(v.x * 1.7 + k, v.y * 1.7 + v.z) * 0.8; p.setXYZ(j, v.x * q, v.y * q * 0.7, v.z * q); }
      shape.computeVertexNormals();
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, color: 0xb4a496, roughness: 0.95 }));
      mesh.scale.setScalar(0.3 + random() ** 2 * 1.5), mesh.castShadow = true, mesh.visible = false;
      scene.add(mesh);
      const z = -55 + random() * 62;
      let x = mid(z) + HALF - 14;
      while (cut_(x, z) < -7 && x < mid(z) + HALF + 40) x += 1;
      return { mesh, x, z, y: cut_(x, z), wait: random() * 1.6, push: 2 + random() * 7, seed: random() * 9, last: i };
    });
    let moment = 0, grain_ = 0;
    const place = (z) => V(mid(z), 0, z);
    return {
      bloom: [0.34, 0.5, 0.9],
      // one stands where one stands and looks round; flying round the wave would lead through the rock
      seated: () => true,
      // the roar comes from where the wave is, whichever way one looks
      turned(cam) {
        const z = Math.min(frontOf(moment), 90), e = cam.matrixWorld.elements;
        cam.updateMatrixWorld();
        const dx = mid(z) - cam.position.x, dz = z - cam.position.z, far = Math.hypot(dx, dz) || 1;
        noiseOf.pan(((e[0] * dx + e[2] * dz) / far) * 0.75 * ease(far, 15, 90));
      },
      hush: (on) => noiseOf.hush(on),
      // what we reckon from the scene: how far the front still is, how fast it comes
      readout(lingo) {
        const front = frontOf(moment), de = lingo !== "en";
        if (moment < 13 || moment > 45) return "";
        if (front > -10) return de ? "Die Flut ist da" : "The flood is here";
        const m = (Math.round(-front / 10) * 10).toLocaleString(de ? "de-DE" : "en-GB");
        return de ? `Flut   ≈ ${m} m entfernt\nTempo  ≈ 65 km/h` : `Flood  ≈ ${m} m away\nSpeed  ≈ 65 km/h`;
      },
      specks: () => ease(moment, 33, 36.5) * (1 - ease(moment, 42, 50)),
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        const front = frontOf(t), near = ease(front, -400, 30);
        moment = t;
        const dim = ease(t, 12, 34) * (1 - ease(t, 52, 68) * 0.6);
        for (const [name, [day, storm]] of Object.entries(gloom)) sky.material.uniforms[name].value.copy(day).lerp(storm, dim);
        sky.material.uniforms.uTime.value = veils.uniforms.uTime.value = now, veils.uniforms.uTone.value.setRGB(0.95 - 0.45 * dim, 0.86 - 0.48 * dim, 0.78 - 0.48 * dim);
        scene.fog.color.copy(haze[0]).lerp(haze[1], dim), flow.uFog.value.copy(scene.fog.color);
        key.intensity = 3.5 - 1.3 * dim, fill.intensity = 1.0 - 0.25 * dim;
        river.flow(now, front, ease(t, 38, 56) * 6, dim, cam), wet.value.set(front, BED + 24 + ease(front, 0, 500) * 11 + flow.uLevel.value);
        const quake = ease(t, 5, 10) * 0.25 + near * 0.75;
        for (const o of mist.all) {
          // most of it over the front, some along the walls and out of the torrent below us
          const over = o.c < 0.72, back = over ? (o.e < 0.3 ? o.e * 40 - 8 : 12 + o.e * 30) : 20 + o.e * Math.min(260, Math.max(20, front + 380)), k = (o.q + now * (0.22 + o.e * 0.2)) % 1, z = (over ? front : Math.min(front, 190)) - back - (o.u * o.u) * 26;
          const on = front > SOURCE + 12 ? 1 : 0, wall = over ? o.u : Math.sign(o.u) * (0.8 + Math.abs(o.u) * 0.25);
          o.x = mid(z) + wall * (HALF + 8) , o.z = z + k * 9;
          o.size = over ? 2.2 + k * (5 + o.q * 7) : 2.4 + k * 6;
          o.y = BED + (over ? (o.e < 0.3 ? 1 + k * 9 : 32 + Math.sin(k * 3.14) * (9 + o.q * 19)) : 30 + flow.uLevel.value + k * 13);
          o.alpha = on * Math.sin(k * 3.14) * (over ? (o.e < 0.3 ? 0.24 : 0.3) : 0.09);
          // low down it is muddy, only high up pale
          const pale = over && o.e >= 0.3 ? 1 : 0.35;
          o.r = 0.8 + 0.12 * pale, o.g = 0.64 + 0.18 * pale, o.b = 0.49 + 0.23 * pale;
          // nothing right in the lens
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
          o.alpha *= ease(d, o.size * 1.2, o.size * 3.4);
        }
        mist.done(cam);
        const running = front > SOURCE + 12 && front < 1000;
        let n_ = 0;
        for (const o of spray.all) {
          const k = (o.q + now * (0.2 + o.e * 0.12)) % 1, puff = n_++ % 9 === 0, z = front - 26 + o.c * 12 + k * 24;
          o.x = mid(z) + o.u * (HALF - 4) + Math.sin(o.c * 40) * k * 6, o.z = z, o.y = BED + 43 + flow.uLevel.value + Math.sin(k * 3.14) * (4 + o.e * o.e * 24) - k * k * 22;
          o.size = puff ? 2 + k * 6 : 0.12 + o.c * o.c * 0.26, o.alpha = running ? (1 - k) * (puff ? 0.34 : 0.6) : 0;
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
          o.alpha *= ease(d, o.size * 1.5, o.size * 4 + 2);
        }
        spray.done(cam);
        // the front meets the tower when it has run to 13 m before us
        const hit = t - (SET_OUT + (-13 - SOURCE) / SPEED);
        for (const o of burst.all) {
          // one after another for a few seconds, the first ones the fastest
          const age = hit - o.q * o.q * 4 + 1.1, life = 5 + o.e * 6, k = age / life;
          o.alpha = 0;
          if (k < 0 || k > 1) continue;
          const round_ = o.way * (0.15 + o.c * 2.5), reach = 12.5 + o.h * 8 + k * (8 + o.e * 24);
          o.x = Math.sin(round_) * reach, o.z = -Math.cos(round_) * reach * 0.9 + age * (2 + o.h * 5);
          o.y = BED + 48 + Math.sin(Math.min(1, k * 2.8) * 1.5708) * (8 + o.e * 12 + o.c * o.c * 40) - k * k * 14, o.size = 5 + Math.sqrt(k) * (9 + o.h * 10);
          const pale = 0.4 + 0.6 * Math.min(1, (o.y - BED - 38) / 30);
          o.r = 0.82 + 0.1 * pale, o.g = 0.66 + 0.16 * pale, o.b = 0.51 + 0.2 * pale;
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
          o.alpha = Math.min(1, k * 14) * (1 - k) * 0.55 * ease(d, o.size * 0.9, o.size * 1.9);
        }
        burst.done(cam);
        for (const o of cloud.all) {
          const k = (o.q + now * (0.05 + o.e * 0.04)) % 1, z = front - 18 - k * 170;
          o.x = mid(z) + o.u * (HALF + 34), o.z = z, o.y = BED + 46 + o.e * 30 + k * (20 + o.c * 40);
          o.size = 11 + k * 17 + o.c * 8, o.alpha = (front > SOURCE + 12 ? 1 : 0) * Math.sin(k * 3.14) * 0.42 * (1 - ease(t, 52, 66));
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
          o.alpha *= ease(d, o.size * 1.5, o.size * 4);
        }
        cloud.done(cam);
        for (const c of chunks) {
          // each breaks off a moment after the front has reached its place; it falls as on Mars, knocks against the ledges, and drowns
          const gone = t - (SET_OUT + (c.z - SOURCE) / SPEED) - 0.3 - c.wait, r = c.mesh.scale.x;
          if (gone <= 0) { c.at = null, (c.mesh.visible = false); continue; }
          if (!c.at || gone < c.age) c.at = V(c.x, c.y + r * 0.4, c.z), (c.v = V(-c.push, 0.6, 1.5)), (c.age = Math.max(0, gone - 9)), (c.spin = V(c.seed % 2, 0.3, 1 + (c.seed % 1) * 2)), (c.sunk = gone > 9);
          while (c.age < gone && !c.sunk) {
            const dt = Math.min(1 / 40, gone - c.age);
            (c.age += dt), (c.v.y -= 3.71 * dt), c.at.addScaledVector(c.v, dt);
            const floor = cut_(c.at.x, c.at.z) + r * 0.5;
            if (c.at.y < floor) {
              const n = V(cut_(c.at.x - 0.7, c.at.z) - cut_(c.at.x + 0.7, c.at.z), 1.4, cut_(c.at.x, c.at.z - 0.7) - cut_(c.at.x, c.at.z + 0.7)).normalize(), hard = c.v.dot(n);
              c.at.y = Math.min(floor, c.at.y + 1.5);
              if (hard < 0) c.v.addScaledVector(n, -1.4 * hard).multiplyScalar(0.86), c.spin.multiplyScalar(-1.2).clampLength(0.5, 6);
              // never at rest on the slope: what is loose here goes over the edge
              c.v.x -= 5 * dt;
            }
            if (c.at.y < river.height(c.at.x, c.at.z)) (c.sunk = true), gone - c.age < 0.1 && river.splash(c.at.x, c.at.y, c.at.z, 0.25 + r * 0.45);
          }
          c.age = gone, (c.mesh.visible = !c.sunk), c.mesh.position.copy(c.at);
          c.mesh.rotation.set(gone * c.spin.x, c.seed + gone * c.spin.y, gone * c.spin.z);
        }
        for (const p of pebbles) p.mesh.position.y = p.y + Math.abs(Math.sin(now * 23 + p.seed * 7)) * 0.045 * quake * (0.4 + (p.seed % 1)), p.mesh.rotation.y = p.seed + now * quake * (p.seed % 2 - 1) * 1.6;
        // one place from beginning to end, with no cut: on the tower in the middle of the canyon. First down to the trembling
        // stones, then up to the bend out of which the flood comes; when it has gone by on both sides, once slowly all the way round
        const lift = ease(t, 6, 12.5), eye = V(0, 0, -0.1 - 1.1 * lift);
        eye.y = cut_(eye.x, eye.z) + 0.62 + lift * 1.5;
        cam.position.copy(eye);
        const seen = Math.min(-70, Math.max(-470, front)), coming = V(mid(seen), BED + 34 + 22 * ease(seen, -70, -400), seen).sub(eye), level_ = Math.hypot(coming.x, coming.z);
        const heading = Math.atan2(coming.x, -coming.z) + track(t, [[38.6, 0], [48.5, Math.PI], [55.5, Math.PI + 0.12], [68, Math.PI * 2]]), down = Math.atan2(coming.y, level_) * (1 - 0.45 * ease(t, 38.8, 45));
        const aim = V(Math.sin(heading) * Math.cos(down), Math.sin(down), -Math.cos(heading) * Math.cos(down)).multiplyScalar(20).add(eye);
        aim.lerp(V(-0.3, cut_(-0.3, -2.6), -2.6), 1 - lift);
        const shake = quake * (0.05 + 0.35 * near * (1 - 0.6 * ease(t, 41, 53))) * eye.distanceTo(aim) * 0.011;
        lens(cam, tall ? track(t, [[0, 56], [13, 60], [19, 42], [28, 56], [36.5, 74], [64, 74]]) : track(t, [[0, 48], [13, 50], [19, 34], [28, 46], [36.5, 62], [64, 62]]));
        cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 4) * shake, aim.z);
        key.position.copy(sun).multiplyScalar(90), key.target.position.set(0, 0, -8);
        const roar = near * (1 - ease(t, 56, 69) * 0.75);
        noiseOf.rumble(ease(t, 4, 12) * 0.24 + roar * (0.7 + tremble(now, 0.35) * 0.14), 60 + near * 80), noiseOf.hiss(roar * 0.65 + 0.03, 600 + near * 900);
        noiseOf.music(track(t, [[0, 0], [8, 0.25], [20, 0.55], [33, 1], [41, 0.9], [52, 0.45], [68, 0.15]]), t < 52 ? [55, 82.4, 110, 130.8] : [55, 110, 138.6, 164.8]);
        // the ground beats before anything is seen; rocks crack; the cliff goes
        [5, 6.6, 8, 9.2, 10.2, 11.1, 11.9].forEach((at, i) => noiseOf.hit("quake" + i, t, at, { volume: 0.3 + i * 0.07, pitch: 42, long: 0.7 }));
        [29, 31.4, 34].forEach((at, i) => noiseOf.hit("crash" + i, t, at, { volume: 0.6 + i * 0.12, pitch: 80, long: 1.4, sharp: 900 }));
        noiseOf.hit("break", t, 36.8, { volume: 1, pitch: 60, long: 3, sharp: 1600 }), noiseOf.hit("fall", t, 38.2, { volume: 0.8, pitch: 110, long: 2.2, sharp: 1200 });
        // rock on rock and rock on wall: a dull knock, louder the nearer it is
        if (loud > 0.12) noiseOf.blip(Math.min(0.7, loud * 0.6), 70 + Math.random() * 90, 0.5), noiseOf.blip(Math.min(0.3, loud * 0.25), 700 + Math.random() * 700, 0.09);
        loud = 0;
        if (near > 0.35 && Math.floor(now * 7) !== grain_) (grain_ = Math.floor(now * 7)), noiseOf.blip(0.1 * roar * Math.random(), 200 + Math.random() * 1400, 0.14);
      },
      dispose: () => noiseOf.stop(),
    };
  },
};
