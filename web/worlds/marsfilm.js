// Two films on Mars: how a rover came down on ropes, and the flood that tore a canyon open billions of years ago.
import * as THREE from "three";
import { V, rand, noise, smooth, crater, stars, materials, parts, surfaceMaps, ground, stones, airSky, sunLight, mirror } from "./kit.js";
import { load } from "./extras.js";
import { rover, marsDay, RED } from "./planets.js";
import { plasma } from "./orbit.js";
import { billows, sounds, chute, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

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
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `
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
        #include <roughnessmap_fragment>`)
      .replace("#include <emissivemap_fragment>", `if (beyond > 0.0) { float e = 0.35 + length(vViewPosition) * 0.0025, l0 = land(lp); vec2 dl = vec2(land(lp + vec2(e, 0.0)) - l0, land(lp + vec2(0.0, e)) - l0) / e;
          normal = normalize(normal - (viewMatrix * vec4(dl.x, 0.0, dl.y, 0.0)).xyz * 1.5 * beyond * flatland); }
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

// the shell the rover travels in: 4.5 m wide, a blunt shield below, a pale cone above
function aeroshell() {
  const g = new THREE.Group(), shield = new THREE.Group(), m = materials(), p = parts(g), q = parts(shield);
  const tan = new THREE.MeshStandardMaterial({ map: burnt("#6e4a30", { across: 28, up: 7, tiles: true, scorch: 1, seed: 6 }), roughness: 0.92, side: THREE.DoubleSide, emissive: 0xff5a1c, emissiveIntensity: 0 }), pale = new THREE.MeshStandardMaterial({ map: burnt("#cbbfa9", { across: 11, up: 6, scorch: 0.3, seed: 8 }), roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide });
  const turn = (list) => new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 72);
  q.add(turn([[0, 0], [0.5, 0.05], [1, 0.22], [2.1, 0.62], [2.25, 0.74], [2.2, 0.84]]), tan);
  p.add(turn([[2.2, 0.84], [2.22, 0.95], [1.55, 1.9], [0.95, 2.5], [0.62, 2.75], [0.6, 2.95], [0, 2.97]]), pale);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; p.rod([Math.sin(a) * 2.21, 0.97, Math.cos(a) * 2.21], [Math.sin(a) * 0.96, 2.51, Math.cos(a) * 0.96], 0.018, m.dark); }
  for (const a of [0.8, 2.4, 3.9, 5.5]) p.cyl(0.13, 0.16, 0.16, m.dark, [Math.sin(a) * 1.75, 1.66, Math.cos(a) * 1.75], [0.7 * Math.cos(a), 0, -0.7 * Math.sin(a)]);
  // hatches, the ring of bolts at the seam, small jets in their pits
  for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832; p.cyl(0.026, 0.026, 0.05, m.metal, [Math.sin(a) * 2.235, 0.9, Math.cos(a) * 2.235], [Math.PI / 2 * Math.cos(a), 0, -Math.PI / 2 * Math.sin(a)], 8); }
  p.add(new THREE.TorusGeometry(2.215, 0.03, 10, 96), m.dark, [0, 0.86, 0], [Math.PI / 2, 0, 0]), p.add(new THREE.TorusGeometry(1.56, 0.018, 8, 80), m.metal, [0, 1.9, 0], [Math.PI / 2, 0, 0]), p.add(new THREE.TorusGeometry(0.62, 0.03, 10, 60), m.dark, [0, 2.76, 0], [Math.PI / 2, 0, 0]);
  g.add(shield);
  return { g, shield, tan };
}

// the descent stage: a frame with round tanks and four pairs of engines at the corners
function crane() {
  const g = new THREE.Group(), m = materials(), p = parts(g), frame = new THREE.MeshStandardMaterial({ color: 0xc8c4ba, roughness: 0.5, metalness: 0.4 }), nozzles = [];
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
  return { g, u, jets };
}

export const skycrane = {
  id: "skycrane", watch: true, brisk: 2.2, runsOn: true, period: 63, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 13.5, len: 9 }, { t: 25, len: 9 }, { t: 38, len: 11 }],
  text: {
    de: { title: "Sieben Minuten Angst", story: [[0, "Kurz vor dem Ziel", "Februar 2021. Mit 20.000 Kilometern in der Stunde stürzt Perseverance in die Marsluft. Helfen kann jetzt niemand."], [13, "Der Ruck", "Ein Fallschirm, so breit wie ein Haus hoch ist, reißt auf. Doch die Luft ist zu dünn, er allein reicht nicht."], [25, "Freier Fall", "Der Rover lässt den Schirm los und fällt. Dann zünden acht Raketen."], [37, "An drei Seilen", "Der Himmelskran bleibt in der Luft stehen und lässt eine Tonne Rover sanft herab."], [49, "Gelandet", "Der Kran kappt die Seile und fliegt davon. Elf Minuten braucht das Funksignal zur Erde, dann bricht dort Jubel aus."]] },
    en: { title: "Seven minutes of terror", story: [[0, "Close to the goal", "February 2021. At 20,000 kilometres an hour Perseverance plunges into the air of Mars. Nobody can help now."], [13, "The jolt", "A parachute as wide as a house is tall snaps open. But the air is too thin, it is not enough on its own."], [25, "Free fall", "The rover lets go of the parachute and drops. Then eight rockets fire."], [37, "On three ropes", "The sky crane stands still in the air and gently lowers a tonne of rover."], [49, "Down and safe", "The crane cuts the ropes and flies away. The radio signal takes eleven minutes to the Earth, then cheers break out there."]] },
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
    low.add(airSky({ low: 0xdcb890, mid: 0xc9a27c, top: 0x96735c, halo: 0xb8bcc4, sun, tight: 14, disc: 0.0034, clouds: 0.16 }));
    const maps = surfaceMaps(SAND, 1100, phone ? 512 : 1024), rock = surfaceMaps({ ...SAND, stones: 250, pits: 10 }, 1, 512);
    low.add(lived(ground(plain, maps, (x, z, y) => { const k = smooth(noise(x / 90, z / 90 + 20), 0.5, 0.7) * 0.26, u = smooth(y, 12, 26) * 0.12; return [1 + u - k, 1 + u * 0.7 - k, 1 - k * 0.9]; }, phone, 1700)));
    for (const o of [{ count: phone ? 700 : 1500, near: 3.4, far: 46, small: 0.03, big: 0.24, seed: 5 }, { count: phone ? 200 : 380, near: 9, far: 130, small: 0.2, big: 1.1, seed: 6 }]) low.add(stones(plain, { ...o, color: 0x7c5e4a, sharp: true, maps: rock }));
    const fill = new THREE.HemisphereLight(0xe8c8a8, 0x6a4a36, 1.0), key = sunLight(scene, sun, 0xffecd8, 3.0, phone, 15);
    scene.add(fill);
    key.shadow.camera.far = 260, key.shadow.camera.updateProjectionMatrix();
    mirror(renderer, scene, 0xcaa480, 0x5a3c2a, sun);
    // --- what comes down
    const { g: shell, shield, tan } = aeroshell(), uFire = { uTime: { value: 0 }, uHot: { value: 0 }, uNoise: { value: filmNoise() } }, [wake, bow] = plasma(uFire), fire = new THREE.Group(), blaze = new THREE.PointLight(0xff8a40, 0, 40, 1.4);
    fire.add(wake, bow), fire.scale.setScalar(0.9), blaze.position.y = -2.4, shell.add(fire, blaze);
    scene.add(shell);
    // 21.5 m wide, on lines 46 m long; the orange and white gores carried a hidden message in truth
    const code = Array.from({ length: 80 * 4 }, () => random() < 0.45), canopy = chute(21.5, 40, (v, k) => (v < 0.16 ? 0xd86a34 : code[(k >> 2) + 80 * Math.min(3, Math.floor(v * 4))] ? 0xd86a34 : 0xf2ece0), { gores: 80, gap: 0.72, flat: 0.5 });
    scene.add(canopy);
    const lift = crane(), car = rover(scene, () => 0, 0, 0, 0), plate = burnt("#e6e0d2", { across: 5, up: 4, scorch: 0.14, seed: 15 });
    car.g.traverse((o) => { if (o.isMesh && o.material.color.getHex() === 0xe8e2d6) (o.material.map = plate), o.material.color.set(0xffffff), (o.material.roughness = 0.5), (o.material.needsUpdate = true); });
    scene.add(lift.g);
    const ropes = Array.from({ length: 4 }, (_, i) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(i < 3 ? 0.014 : 0.022, i < 3 ? 0.014 : 0.022, 1, 8), new THREE.MeshStandardMaterial({ color: i < 3 ? 0xe8e4d8 : 0x3a3a3c, roughness: 0.7 })); scene.add(r); return r; });
    const dust = billows(scene, phone ? 170 : 300, { sun, sunColour: 0xffd8b4, sky: 0xcaa482, below: 0x8a6448, fog: 0.004, fogColour: 0xcfa884, soft: 1.6 });
    dust.all.forEach((o) => Object.assign(o, { a: random() * 6.2832, q: random(), c: random(), e: random(), r: 0.66, g: 0.46, b: 0.32 }));
    const REAL = { open: 13.2, drop: 17.4, free: 24.6, light: 27.2, hover: 36.5, touch: 45.5, cut: 46.6 };
    const up = V(0, 1, 0), from = V(0, 0, 0), to = V(0, 0, 0), floor = plain(0, 0);
    // the height of the falling thing over the floor: scaled down, the times shortened
    const tall_ = (t) => track(t, [[12, 1180], [13.2, 1080], [24.6, 520], [27.2, 330], [31, 120], [35, 30], [36.5, 21.5], [38, 20.5], [45.5, 7.62], [46.6, 7.6]]);
    return {
      bloom: [0.45, 0.5, 0.85],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, part = t < 12 ? 0 : 1;
        high.visible = part === 0, low.visible = part === 1;
        scene.fog = part ? (scene.fog ?? new THREE.FogExp2(0xcfa884, 0.00055)) : null;
        uFire.uTime.value = lift.u.uTime.value = now;
        let shake = 0;
        const inside = t < REAL.free;
        car.g.visible = lift.g.visible = !inside || (part === 1 && t > REAL.drop);
        shell.visible = t < REAL.free + 5, canopy.visible = part === 1 && t < REAL.free + 5;
        ropes.forEach((r) => (r.visible = false));
        fire.visible = part === 0;
        if (part === 0) {
          const hot = ease(t, 2.6, 7.5);
          uFire.uHot.value = hot * (0.8 + 0.05 * Math.sin(now * 41));
          blaze.intensity = hot * 190, tan.emissiveIntensity = hot * 2.2;
          key.position.copy(sun).multiplyScalar(90), key.target.position.set(0, 0, 0), key.intensity = 2.6, fill.intensity = 0.3;
          shell.position.set(0, 0, 0), shell.rotation.set(-0.42 + Math.sin(now * 0.8) * 0.02, 0.2, -1.05), shield.visible = true, shield.position.set(0, 0, 0);
          globe.rotation.y = 1.1 + t * 0.014;
          const back = V(0, 1, 0).applyEuler(shell.rotation), u = ease(t, -2, 14), a = 0.35 + u * 1.2, d = (tall ? 20 : 14) - u * 5;
          cam.position.set(Math.sin(a) * d, 1.6 + u * 1.4, Math.cos(a) * d);
          lens(cam, tall ? 58 : 46), (shake = hot * 0.12);
          cam.lookAt(tremble(now) * shake + back.x * 3, 1 + tremble(now + 3) * shake + back.y * 3, back.z * 3);
          dust.all.forEach((o) => (o.alpha = 0)), dust.done(cam);
        } else {
          const y = floor + tall_(Math.min(t, REAL.cut)), swing = Math.sin(now * 1.1) * 0.1 * (1 - ease(t, 20, 26)), drift = 160 * (1 - ease(t, 12, 34));
          key.intensity = 3.0, fill.intensity = 0.95, blaze.intensity = 0, tan.emissiveIntensity = 1.6 * (1 - ease(t, 12, 19));
          // the shell on its parachute
          const gone = Math.max(0, t - REAL.free);
          const open = ease(t, REAL.open, REAL.open + 0.55), pump = 1 + 0.09 * Math.sin((t - REAL.open) * 17) * Math.exp(-Math.max(0, t - REAL.open - 0.4) * 1.6);
          const sx = drift + gone * 9 + swing * 6, sy = y + gone * 15 + (inside ? 0 : 4);
          shell.position.set(sx, sy, 0), shell.rotation.set(swing * 0.8, now * 0.1, swing);
          canopy.position.set(sx, sy + 2.9, 0), canopy.rotation.set(swing * 0.5 - 0.02, 0, swing * 1.2);
          canopy.scale.set(Math.max(0.03, open * pump), Math.max(0.05, ease(t, REAL.open - 0.7, REAL.open)), Math.max(0.03, open * (2 - pump)));
          const off = Math.max(0, t - REAL.drop);
          shield.visible = t < REAL.drop + 6;
          shield.position.set(-off * 1.5, -off * off * 3.2, off * 0.8), shield.rotation.set(off * 0.3, 0, off * 0.22);
          // rover and crane: folded in the shell, then on their own, then on the ropes
          const down = ease(t, REAL.hover + 1.2, REAL.touch - 1.2) * 6.4, cut = Math.max(0, t - REAL.cut), touched = t >= REAL.touch;
          const lean = Math.sin(ease(t, REAL.free, REAL.free + 1.6) * 3.14) * -0.5 + Math.sin(now * 1.7) * 0.02;
          lift.g.position.set(inside ? sx : drift, inside ? sy + 1.35 : y - 1.2 + 0, 0);
          if (cut > 0) lift.g.position.add(V(-cut * cut * 5.2, cut * 2 + cut * cut * 3.4, -cut * cut * 3.2));
          lift.g.rotation.set(inside ? swing * 0.8 : Math.sin(now * 1.3) * 0.015, 0.6, inside ? swing : lean + ease(cut, 0, 1.4) * 0.62);
          const hang = touched ? floor : lift.g.position.y - 1.95 - down;
          car.g.position.set(lift.g.position.x, Math.max(floor, hang), lift.g.position.z);
          if (cut > 0) car.g.position.set(0, floor, 0);
          car.g.rotation.set(0, 0.6 + (touched ? 0 : Math.sin(now * 0.9) * 0.05 * ease(down, 0, 3)), down > 0 && !touched ? Math.sin(now * 1.4) * 0.018 : 0);
          // the wheels swing down on the ropes
          const wheels = ease(t, REAL.hover + 2.5, REAL.hover + 4.2);
          car.wheels.forEach((w) => (w.position.y = 0.3 + (1 - wheels) * 0.42));
          if (!inside && cut === 0 && down > 0.05) ropes.forEach((r, i) => {
            from.set([-0.5, 0.5, 0, 0.12][i], -0.05, [-0.4, -0.4, 0.5, 0.1][i]).applyEuler(lift.g.rotation).add(lift.g.position);
            to.set([-0.7, 0.7, 0, 0.3][i], 1.32, [-0.6, -0.6, 0.85, 0.2][i]).applyEuler(car.g.rotation).add(car.g.position);
            r.visible = true, r.position.copy(from).lerp(to, 0.5), r.scale.set(1, from.distanceTo(to), 1), r.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
          });
          const burn = ease(t, REAL.light, REAL.light + 0.25) * (0.85 + 0.15 * Math.sin(now * 53));
          lift.u.uPower.value = burn;
          lift.jets.forEach(({ jet, outer }) => ((jet.visible = burn > 0.01 && (outer || t < REAL.hover)), (jet.scale.y = 0.85 + 0.2 * Math.sin(now * 61 + jet.position.x * 9))));
          // the storm under the jets
          const near = ease(t, 33, 38) * (1 - ease(t, REAL.cut + 0.4, REAL.cut + 5)), centre = cut > 0 ? lift.g.position : car.g.position;
          for (const o of dust.all) {
            const k = (o.q + now * (0.16 + o.c * 0.16)) % 1, r = 4.5 + k * (22 + o.e * 26), lane = o.a + Math.sin(o.c * 40) * 0.15;
            o.x = Math.cos(lane) * r + centre.x * 0.2, o.z = Math.sin(lane) * r + centre.z * 0.2;
            o.size = 0.9 + k * (4 + o.c * 4), o.y = plain(o.x, o.z) + o.size * 0.35 + k * k * o.e * 5;
            // the side towards the lens stays open
            const veil = Math.max(0, Math.cos(lane - 1.05));
            o.alpha = near * Math.sin(k * 3.14) * 0.62 * (1 - veil * 0.85);
          }
          dust.done(cam);
          key.position.copy(sun).multiplyScalar(120).add(car.g.position), key.target.position.copy(car.g.position);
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
            const u = ease(t, 33, 47), a = 0.62 + u * 0.32 + Math.max(0, t - 47) * 0.012, d = (tall ? 17 : 15) - u * 5.5, s = cut > 0 ? V(0, floor, 0).lerp(lift.g.position, ease(cut, 0.4, 2) * (1 - ease(cut, 2.6, 5)) * 0.35) : lift.g.position;
            eye = V(Math.sin(a) * d, 0, Math.cos(a) * d), eye.y = plain(eye.x, eye.z) + 1.1;
            aim = V(s.x * 0.8, cut > 0 ? s.y + 0.4 : (s.y + car.g.position.y) / 2 + 0.6, s.z * 0.8), (fov = (tall ? 66 : 54) - (tall ? 34 : 28) * (1 - ease(t, 34, 39)));
            shake = near * 0.05;
          }
          cam.position.copy(eye), lens(cam, fov);
          cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 5) * shake, aim.z);
        }
        const wind = part === 0 ? ease(t, 3, 9) : 0, jets = part ? lift.u.uPower.value * (1 - ease(t, REAL.cut + 1, REAL.cut + 6)) : 0;
        noiseOf.rumble(wind * 0.4 + jets * 0.42, 120), noiseOf.hiss(wind * 0.25 + jets * 0.35 + (part ? 0.08 : 0), 900);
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
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `${SOFT}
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
const HALF = 44, BED = -58;
// the canyon comes out of the distance ahead and passes below us on the left
const mid = (z) => -74 + 84 * smooth(-z, 40, 360) - 70 * smooth(-z, 420, 900) + Math.sin(z / 90) * 7;
const gorgeWall = (x, z) => Math.abs(x - mid(z)) + (noise(z / 34, x / 40 + 3) - 0.5) * 26 + (noise(z / 9, x / 11) - 0.5) * 8;
const cut_ = (x, z) => {
  const wall = smooth(gorgeWall(x, z), HALF - 12, HALF + 26), steps = Math.floor(wall * 6) / 6 + smooth((wall * 6) % 1, 0.3, 1) / 6;
  const bed = BED + (noise(x / 14, z / 14) - 0.5) * 7, top = (noise(x / 80 + 9, z / 80) - 0.5) * 16 * smooth(Math.hypot(x, z), 12, 90) + (noise(x / 13, z / 13) - 0.5) * 1.6 + (noise(x / 3, z / 3) - 0.5) * 0.22;
  return bed + (top - bed) * steps;
};

export const marsflood = {
  id: "marsflood", watch: true, brisk: 2.2, runsOn: true, period: 58, exposure: 1.02,
  shots: [{ t: 1.5, len: 9 }, { t: 14, len: 8 }, { t: 24, len: 9 }, { t: 36, len: 11 }],
  text: {
    de: { title: "Die Riesenflut auf dem Mars", story: [[0, "Der Mars vor Milliarden Jahren", "Ein trockener Canyon. Kein Wind, kein Laut. Dann fangen die ersten Steine an zu zittern."], [12, "Am Horizont", "Tief unter dem Boden stand Wasser unter Druck. Jetzt bricht es aus und kommt als braune Wand."], [24, "Die Welle", "Schneller als ein Auto auf der Landstraße, voller Schlamm und Felsen, groß wie Häuser."], [36, "Stärker als alles auf der Erde", "Manche Forscher schätzen: bis zu hundertmal so stark wie jede bekannte Flut bei uns."], [46, "Dann wurde es still", "Der Mars trocknete aus und wurde kalt. Doch die Täler dieser Fluten sieht man noch heute aus dem All."]] },
    en: { title: "The giant flood on Mars", story: [[0, "Mars, billions of years ago", "A dry canyon. No wind, not a sound. Then the first stones begin to tremble."], [12, "On the horizon", "Deep under the ground, water stood under pressure. Now it bursts out and comes as a brown wall."], [24, "The wave", "Faster than a car on a country road, full of mud and rocks as big as houses."], [36, "Stronger than anything on the Earth", "Some researchers estimate: up to a hundred times as strong as any flood known here."], [46, "Then all was still", "Mars dried out and grew cold. Yet the valleys of these floods can still be seen from space today."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, random = rand(36), noiseOf = sounds(quiet), sun = V(-0.5, 0.36, -0.62).normalize();
    scene.add(airSky({ low: 0xe0bc96, mid: 0xb89a84, top: 0x5e6070, halo: 0xfff0d8, sun, tight: 16, disc: 0.0075, clouds: 0.35 }));
    scene.fog = new THREE.FogExp2(0xd2ae8c, 0.00115);
    scene.add(new THREE.HemisphereLight(0xe6ccb4, 0x5c4030, 1.0));
    const key = sunLight(scene, sun, 0xffe6c8, 3.5, phone, 40);
    const CLAY = { ...SAND, base: [150, 98, 68] }, maps = surfaceMaps(CLAY, 640, phone ? 512 : 1024), rock = surfaceMaps({ ...CLAY, stones: 250, pits: 10 }, 1, 512);
    const layers = (x, z, y) => (y < BED + 5 ? [0.82, 0.8, 0.8] : [1, 1, 1]);
    scene.add(layered(ground(cut_, maps, layers, phone, 1000)));
    scene.add(stones(cut_, { count: phone ? 700 : 1500, near: 1.6, far: 40, small: 0.03, big: 0.3, color: 0x7e5a46, sharp: true, seed: 7, maps: rock }));
    scene.add(stones(cut_, { count: phone ? 260 : 520, near: 34, far: 210, small: 0.3, big: 2.6, color: 0x7e5a46, sharp: true, jagged: true, seed: 8, maps: rock }));
    mirror(renderer, scene, 0xd2b090, 0x54382a, sun);
    // the water: a sheet over the whole canyon; every point knows how long ago the front passed it
    const cols = phone ? 90 : 130, rows = phone ? 460 : 700, z0 = 170, z1 = -900, at = [], side = [], index = [];
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, z = z0 + (z1 - z0) * (v * 0.45 + v * v * 0.55);
      for (let i = 0; i <= cols; i++) { const u = (i / cols) * 2 - 1; at.push(mid(z) + u * (HALF + 24), 0, z), side.push(u); if (i < cols && j < rows) { const k = j * (cols + 1) + i; index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); } }
    }
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), sheet.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1)), sheet.setIndex(index);
    const flow = { uTime: { value: 0 }, uFront: { value: -900 }, uLevel: { value: 0 }, uSun: { value: sun }, uFog: { value: new THREE.Color(0xd2ae8c) }, uNoise: { value: filmNoise() } };
    const LIQUID = `${FILM}
      uniform float uTime, uFront, uLevel;
      float reach(vec3 p, float s) { return uFront - p.z - s * s * 14.0 + (noise(vec3(p.x * 0.05, 1.0, uTime * 0.7)) - 0.5) * 12.0 - (noise(vec3(p.x * 0.21, 5.0, uTime * 1.3)) - 0.5) * 5.0; }
      float depth(float u) { return u < 0.0 ? 0.0 : (1.0 - exp(-u * 0.34)) * 21.0 + 7.0 * exp(-pow((u - 16.0) / 13.0, 2.0)) + min(u * 0.022, 12.0) + uLevel; }
      float swell(vec3 p) { vec2 q = vec2(p.x, p.z - uTime * 26.0); return (noise(vec3(q * vec2(0.045, 0.03), uTime * 0.5)) - 0.5) * 9.0 + (noise(vec3(q * vec2(0.13, 0.09), uTime * 0.9 + 4.0)) - 0.5) * 4.4; }
      float chop(vec3 p) { vec2 q = vec2(p.x, p.z - uTime * 26.0); return (noise(vec3(q * vec2(0.34, 0.2), uTime * 1.1)) - 0.5) * 2.4 + (noise(vec3(q * vec2(0.9, 0.6), uTime * 1.7)) - 0.5) * 0.6; }`;
    const water = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
      uniforms: flow, side: THREE.DoubleSide,
      vertexShader: `attribute float aSide; varying vec3 vW; varying float vU, vSide, vHigh; ${LIQUID}
        void main() { vec3 p = position; float u = reach(p, aSide), d = depth(u); vU = u; vSide = aSide; vHigh = swell(p) * smoothstep(0.0, 24.0, u); p.y = ${BED.toFixed(1)} - 6.0 + d * 1.15 + vHigh + (u > 0.0 ? 4.0 : 0.0); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uSun, uFog; varying vec3 vW; varying float vU, vSide, vHigh; ${LIQUID}
        void main() {
          if (vU < 0.0) discard;
          float far = length(cameraPosition - vW), near = 1.0 - smoothstep(60.0, 240.0, far), close = 1.0 - smoothstep(25.0, 90.0, far);
          vec2 s = vec2(vW.x, vW.z - uTime * 26.0);
          // three sizes of waves: the great swell, the chop on it, and wavelets close by; all of them turn over as they run
          float e = 0.8 + far * 0.008, w0 = swell(vW), h = chop(vW);
          vec2 slope = vec2(w0 - swell(vW + vec3(2.6, 0.0, 0.0)), w0 - swell(vW + vec3(0.0, 0.0, 2.6))) / 2.6 + vec2(h - chop(vW + vec3(e, 0.0, 0.0)), h - chop(vW + vec3(0.0, 0.0, e))) / e * (1.0 - smoothstep(60.0, 300.0, far) * 0.7);
          float r0 = film4(vec3(s * 0.55, uTime * 0.9)), wet = 0.5;
          if (near > 0.0) { float d = 0.16; slope += vec2(r0 - film4(vec3((s + vec2(d, 0.0)) * 0.55, uTime * 0.9)), r0 - film4(vec3((s + vec2(0.0, d)) * 0.55, uTime * 0.9))) / d * 1.5 * near; }
          if (close > 0.0) { float d = 0.05; wet = film4(vec3(s * 2.1, uTime * 1.6)); slope += vec2(wet - film4(vec3((s + vec2(d, 0.0)) * 2.1, uTime * 1.6)), wet - film4(vec3((s + vec2(0.0, d)) * 2.1, uTime * 1.6))) / d * 0.34 * close; }
          vec3 n = normalize(vec3(slope.x, 1.0, slope.y)), eye = normalize(cameraPosition - vW);
          float rim = 0.03 + 0.97 * pow(1.0 - max(dot(n, eye), 0.0), 5.0), shine = pow(max(dot(reflect(-uSun, n), eye), 0.0), 60.0), lit = max(dot(n, uSun), 0.0) * 1.15 + 0.4;
          vec3 back = reflect(-eye, n), sky = mix(vec3(0.52, 0.35, 0.24), vec3(0.26, 0.21, 0.19), smoothstep(0.0, 0.7, back.y));
          // foam rides on the crests, breaks into a net behind them, and boils at the front and along the walls
          vec2 drift = s + (vec2(noise(vec3(s * 0.09, uTime * 0.2)), noise(vec3(s * 0.09, 8.0 + uTime * 0.2))) - 0.5) * 9.0;
          float body = film4(vec3(drift * 0.12, uTime * 0.16)), net = 1.0 - abs(2.0 * film4(vec3(drift * 0.34, uTime * 0.3)) - 1.0), bits = mix(0.5, film4(vec3(s * 1.5, uTime * 1.2)), near), froth = mix(0.5, film4(vec3(s * 6.0, uTime * 1.8)), close);
          float want = exp(-vU / 30.0) * 0.55 + smoothstep(0.6, 0.95, abs(vSide)) * 0.3 + smoothstep(1.0, 5.5, vHigh + h) * 0.42;
          float foam = smoothstep(0.62, 0.92, body * 0.75 + want + (bits - 0.5) * 0.5) + pow(max(net, 0.0), 9.0) * 0.5 * smoothstep(0.38, 0.6, body + want * 0.5);
          foam = clamp(foam * (0.35 + 1.3 * smoothstep(0.32, 0.62, bits)) * (0.55 + 0.9 * smoothstep(0.35, 0.62, froth)), 0.0, 1.0);
          vec3 mud = mix(vec3(0.075, 0.036, 0.018), vec3(0.25, 0.135, 0.075), smoothstep(-5.0, 6.0, vHigh + h));
          vec3 col = mud * lit + sky * rim * 0.62 + vec3(1.5, 1.12, 0.78) * shine * 0.55;
          col = mix(col, vec3(0.52, 0.37, 0.255) * (0.45 + 0.65 * lit) * (0.72 + 0.56 * bits), foam * 0.86);
          // the front itself: a steep dark wall of mud with torn threads that fall down it
          vec3 big = normalize(cross(dFdx(vW), dFdy(vW))); big *= sign(big.y + 1e-5);
          float steep = smoothstep(0.75, 0.35, big.y) * exp(-vU / 22.0), streak = film4(vec3(vW.x * 0.42, vW.y * 0.12 + uTime * 1.4, vW.z * 0.42)), rag = film4(vec3(vW.x * 1.6, vW.y * 0.5 + uTime * 3.0, vW.z * 1.6));
          col = mix(col, mix(vec3(0.07, 0.034, 0.018), vec3(0.62, 0.46, 0.33), smoothstep(0.46, 0.74, streak * 0.65 + rag * 0.4)) * (0.55 + 0.5 * lit), steep);
          col = mix(col, uFog, 1.0 - exp(-far * far * 0.00000132));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    water.frustumCulled = false;
    scene.add(water);
    const mist = billows(scene, phone ? 300 : 460, { sun, sunColour: 0xffe4c4, sky: 0xc89a7c, below: 0x7a4c36, fog: 0.0012, fogColour: 0xd2ae8c, soft: 1.3 });
    mist.all.forEach((o) => Object.assign(o, { u: random() * 2 - 1, q: random(), c: random(), e: random() }));
    // rocks as big as houses, tumbling along in the front
    const boulders = Array.from({ length: phone ? 26 : 44 }, () => {
      const shape = new THREE.IcosahedronGeometry(1, 3), p = shape.attributes.position, k = random() * 90;
      for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), s = 0.72 + noise(v.x * 1.4 + k, v.y * 1.4 + v.z * 1.1) * 0.6; p.setXYZ(i, v.x * s, v.y * s * 0.85, v.z * s); }
      shape.computeVertexNormals();
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, color: 0x6e4a38, roughness: 0.42 }));
      mesh.scale.setScalar(1.2 + random() ** 2 * 4.6);
      scene.add(mesh);
      return { mesh, u: random() * 1.5 - 0.75, back: 3 + random() * 80, seed: random() * 40, spin: 0.7 + random() * 1.8 };
    });
    // pebbles on our ledge: they dance before anything can be seen
    const pebbles = Array.from({ length: 60 }, () => {
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x6e5240, roughness: 0.95, flatShading: true })), a = random() * 6.28, d = 0.4 + random() * 3.4, s = 0.02 + random() * 0.05;
      mesh.scale.set(s * 1.3, s, s), mesh.castShadow = true, mesh.rotation.set(random() * 3, random() * 3, 0);
      const x = Math.cos(a) * d - 1.5, z = Math.sin(a) * d - 4.4;
      mesh.position.set(x, cut_(x, z) + s * 0.6, z), scene.add(mesh);
      return { mesh, y: cut_(x, z) + s * 0.6, seed: random() * 9 };
    });
    const place = (z) => V(mid(z), 0, z);
    return {
      bloom: [0.3, 0.5, 0.92],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        // 38 metres a second, about 140 km/h
        const front = -860 + Math.max(0, t - 10) * 38, near = ease(front, -520, 30);
        flow.uTime.value = now, flow.uFront.value = front, flow.uLevel.value = ease(t, 33, 50) * 9;
        const quake = ease(t, 5, 10) * 0.25 + near * 0.75;
        for (const o of mist.all) {
          // most of it over the front, some along the walls and out of the torrent below us
          const over = o.c < 0.72, back = over ? o.e * 34 - 9 : 20 + o.e * Math.min(260, Math.max(20, front + 380)), k = (o.q + now * (0.32 + o.e * 0.3)) % 1, z = Math.min(front, 190) - back - (o.u * o.u) * 26;
          const on = front > -840 ? 1 : 0, wall = over ? o.u : Math.sign(o.u) * (0.8 + Math.abs(o.u) * 0.25);
          o.x = mid(z) + wall * (HALF + 8) , o.z = z + k * 9;
          o.size = over ? 2.2 + k * (5 + o.q * 7) : 2.4 + k * 6;
          o.y = BED + (over ? (o.e < 0.22 ? 1 + k * 6 : 17 + Math.sin(k * 3.14) * (7 + o.q * 17)) : 26 + flow.uLevel.value + k * 13);
          o.alpha = on * Math.sin(k * 3.14) * (over ? 0.5 : 0.32), o.r = 0.74, o.g = 0.58, o.b = 0.45;
          // nothing right in the lens
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
          o.alpha *= ease(d, o.size * 1.2, o.size * 3.4);
        }
        mist.done(cam);
        for (const b of boulders) {
          const z = Math.min(front, 260) - b.back - b.u * b.u * 26, jump = Math.abs(Math.sin(now * 1.5 + b.seed));
          b.mesh.visible = front > -840 && z < 180;
          b.mesh.position.set(mid(z) + b.u * HALF * 0.8, BED + 9 + Math.min(1, b.back / 14) * 7 + jump * 5 + flow.uLevel.value * 0.8, z);
          b.mesh.rotation.set(now * b.spin, b.seed, now * b.spin * 0.6);
        }
        for (const p of pebbles) p.mesh.position.y = p.y + Math.abs(Math.sin(now * 23 + p.seed * 7)) * 0.045 * quake * (0.4 + (p.seed % 1)), p.mesh.rotation.y = p.seed + now * quake * (p.seed % 2 - 1) * 1.6;
        // the lens: low over the trembling stones, up to the horizon, then down along the wave
        const lift = ease(t, 6, 13), out = ease(t, 8, 18), x = -3 * lift - 21 * out, z = 1.5 - 5 * lift + 6 * out, eye = V(x, Math.max(cut_(x, z), -2) + 0.55 + lift * 1.5 + out * 9 + ease(t, 34, 48) * 5, z);
        cam.position.copy(eye);
        const wave = Math.min(front, 0), far = place(-330), chase = place(Math.min(-46, wave - 12)), a = ease(t, 19, 29);
        far.y = -20, chase.y = BED + 30;
        const aim = V(-1.6, cut_(-1.6, -5) + 0.1, -5).lerp(far.clone().lerp(chase, a), lift);
        if (t > 33) aim.lerp(V(mid(-130), -26, -130), ease(t, 33, 43));
        const shake = quake * (0.06 + 0.5 * near) * Math.hypot(aim.x - x, aim.z - z) * 0.012;
        lens(cam, tall ? track(t, [[0, 58], [13, 60], [17, 34], [22, 50], [30, 78], [50, 76]]) : track(t, [[0, 48], [13, 50], [17, 28], [22, 40], [30, 66], [50, 64]]));
        cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 4) * shake, aim.z);
        key.position.copy(sun).multiplyScalar(90), key.target.position.set(0, 0, -8);
        noiseOf.rumble(ease(t, 4, 12) * 0.22 + near * 0.6, 60 + near * 70), noiseOf.hiss(near * 0.5 + 0.04, 600 + near * 500);
      },
      dispose: () => noiseOf.stop(),
    };
  },
};
