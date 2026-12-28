// People in space: a walk outside the space station from night into sunrise, the fiery way home in a capsule, and the Earth rising over the Moon.
import * as THREE from "three";
import { V, rand, noise, smooth, stars, materials, parts, airSky, sunLight, mirror } from "./kit.js";
import { load, livingEarth } from "./extras.js";
import { light } from "./space.js";
import { billows, rays, water, sounds, chute, flare, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { astronaut } from "./people.js";

// ---- outside the station
// a red sprite: a jellyfish of light high above a thunderstorm, some 50 to 90 km up; there for a few thousandths of a second
function spriteMap(seed) {
  const c = document.createElement("canvas");
  c.width = 256, c.height = 512;
  const g = c.getContext("2d"), random = rand(seed);
  g.globalCompositeOperation = "lighter";
  const soft = (x, y, r, a, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`), q.addColorStop(1, `rgba(${col},0)`), (g.fillStyle = q), g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 26; i++) {
    const x0 = 128 + (random() - 0.5) * 120, top = 60 + Math.abs(x0 - 128) * 0.5 + random() * 40;
    let x = x0, y = top + 60;
    for (let k = 0; k < 90; k++) (y += 4), (x += (random() - 0.5) * 3 + (x0 - 128) * 0.004), soft(x, y, 7 * (1 - k / 90) + 1.5, 0.2 * (1 - k / 90) ** 1.5, "255,60,90");
    x = x0;
    for (let k = 0; k < 24; k++) soft(x + (random() - 0.5) * 4, top + 60 - k * 4, 13 - k * 0.3, 0.14 * (1 - k / 24), "255,40,60");
  }
  soft(128, 130, 110, 0.32, "255,40,50"), soft(128, 190, 60, 0.25, "255,150,170");
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// white cloth of the station: quilted squares, straps, labels and small burns of eight kinds of dirt
function quilt(across = 8, up = 6, base = "#d9d8d2", seed = 3) {
  const c = document.createElement("canvas"), random = rand(seed);
  c.width = c.height = 1024;
  const g = c.getContext("2d"), w = 1024 / across, h = 1024 / up;
  g.fillStyle = base, g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const x = i * w, y = j * h, q = g.createRadialGradient(x + w / 2, y + h * 0.42, 2, x + w / 2, y + h / 2, w * 0.75);
    q.addColorStop(0, `rgba(255,255,255,${0.2 + random() * 0.12})`), q.addColorStop(1, `rgba(70,68,62,${0.16 + random() * 0.14})`), (g.fillStyle = q), g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(60,58,54,0.55)", g.lineWidth = 2, g.strokeRect(x, y, w, h);
    g.fillStyle = "rgba(90,88,84,0.8)";
    for (const [a, b] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) g.beginPath(), g.arc(x + a, y + b, 3, 0, 6.3), g.fill();
    if (random() < 0.12) (g.fillStyle = "rgba(20,24,32,0.75)"), g.fillRect(x + w * 0.2, y + h * 0.3, w * 0.5, 5), g.fillRect(x + w * 0.2, y + h * 0.3 + 11, w * 0.34, 5);
    if (random() < 0.05) (g.fillStyle = "rgba(190,150,20,0.8)"), g.fillRect(x + 6, y + h * 0.7, w - 12, 9);
  }
  for (let i = 0; i < 300; i++) (g.fillStyle = `rgba(60,50,36,${random() * 0.12})`), g.fillRect(random() * 1024, random() * 1024, 2 + random() * 14, 2 + random() * 30);
  const map = new THREE.CanvasTexture(c);
  return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 8), (map.wrapS = map.wrapT = THREE.RepeatWrapping), map;
}

function station(scene) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  const white = new THREE.MeshStandardMaterial({ map: quilt(3, 3), roughness: 0.75 }), grey = new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: 0.4, metalness: 0.75 }), yellow = new THREE.MeshStandardMaterial({ color: 0xc89a20, roughness: 0.55 });
  // the truss: six-sided cage with boxes, cables and handrails, running from the left into the depth
  const T = new THREE.Group(), q = parts(T);
  for (let k = 0; k < 16; k++) {
    const x = -10 + k * 2.4;
    for (const [y, z] of [[1.1, -0.8], [1.1, 0.8], [-1.1, -0.8], [-1.1, 0.8]]) {
      q.box(2.4, 0.13, 0.13, grey, [x + 1.2, y, z]);
      q.rod([x, y, z], [x + 2.4, -y, z], 0.045, grey);
    }
    for (const z of [-0.8, 0.8]) q.box(0.15, 2.3, 0.15, grey, [x, 0, z]);
    for (const y of [-1.1, 1.1]) q.box(0.15, 0.15, 1.7, grey, [x, y, 0]);
    if (k % 3 === 0) q.box(1.5, 1.4, 1.1, k % 2 ? m.gold : white, [x + 1.2, 0.1, 0]);
    if (k % 3 === 1) q.box(0.8, 0.9, 1.5, white, [x + 1.2, -0.3, 0]), q.cyl(0.3, 0.3, 1, grey, [x + 1.2, 0.6, 0], [0, 0, 1.57]);
    q.rod([x + 0.5, 1.32, 0.86], [x + 1.9, 1.32, 0.86], 0.02, yellow), q.rod([x + 0.5, 1.32, 0.86], [x + 0.5, 1.12, 0.84], 0.016, yellow), q.rod([x + 1.9, 1.32, 0.86], [x + 1.9, 1.12, 0.84], 0.016, yellow);
    for (const s of [0.35, -0.2, -0.5]) q.rod([x, s, 0.92 + Math.sin(k) * 0.03], [x + 2.4, s + Math.sin(k * 3) * 0.05, 0.92], 0.028, s > 0 ? white : m.dark);
  }
  T.position.set(-0.6, -3.5, -6.0), T.rotation.set(0.12, 0.2, 0.03);
  g.add(T);
  // a module with its shields and rails; at its end the cupola, where a warm light burns
  const M = new THREE.Group(), n = parts(M), hull = new THREE.MeshStandardMaterial({ map: quilt(14, 6, "#d6d5cf", 9), roughness: 0.7 }), lit = new THREE.MeshStandardMaterial({ color: 0x20160c, emissive: 0xffc070, emissiveIntensity: 1.5, roughness: 0.15 });
  n.cyl(2.1, 2.1, 9, hull, [0, 0, 0], undefined, 56), n.cyl(1.5, 2.1, 0.8, white, [0, -4.9, 0], undefined, 56), n.cyl(2.16, 2.16, 0.22, grey, [0, 4.4, 0], undefined, 56), n.cyl(2.16, 2.16, 0.22, grey, [0, -4.3, 0], undefined, 56), n.cyl(1.5, 1.5, 0.5, grey, [0, -5.5, 0], undefined, 40);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832 + 0.3;
    n.rod([Math.cos(a) * 2.24, -3.6, Math.sin(a) * 2.24], [Math.cos(a) * 2.24, 3.6, Math.sin(a) * 2.24], 0.022, yellow);
    for (let k = 0; k <= 6; k++) n.rod([Math.cos(a) * 2.08, -3.6 + k * 1.2, Math.sin(a) * 2.08], [Math.cos(a) * 2.24, -3.6 + k * 1.2, Math.sin(a) * 2.24], 0.018, yellow);
    // the six side windows of the cupola, with their open shutters
    const b = (i / 6) * 6.2832, x = Math.cos(b), z = Math.sin(b), g2 = new THREE.Group(), u = parts(g2);
    u.add(new THREE.PlaneGeometry(0.9, 0.62), lit, [0, 0, 0.01]);
    for (const [bw, bh, bx, by] of [[1.12, 0.1, 0, 0.36], [1.12, 0.1, 0, -0.36], [0.1, 0.8, 0.52, 0], [0.1, 0.8, -0.52, 0]]) u.box(bw, bh, 0.1, grey, [bx, by, 0.02]);
    u.box(1.05, 0.72, 0.05, white, [0, 0.72, 0.42], [-0.9, 0, 0]);
    g2.position.set(x * 1.12, -6.1, z * 1.12), g2.rotation.order = "YXZ", g2.rotation.set(0.62, Math.PI / 2 - b, 0), M.add(g2);
  }
  n.add(new THREE.CircleGeometry(0.62, 40), lit, [0, -6.52, 0], [Math.PI / 2, 0, 0]), n.add(new THREE.TorusGeometry(0.68, 0.08, 12, 48), grey, [0, -6.5, 0], [Math.PI / 2, 0, 0]);
  const warm = new THREE.PointLight(0xffb868, 5, 9, 1.6);
  warm.position.set(0, -7.2, 0), M.add(warm);
  M.position.set(4.2, 3.9, -13.5), M.rotation.set(0.5, 0, 0.42), g.add(M);
  // the great wings: thin gold sheets of cells
  const c = document.createElement("canvas");
  c.width = 512, c.height = 128;
  const d = c.getContext("2d");
  d.fillStyle = "#3a2a14", d.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 8; j++) (d.fillStyle = `rgb(${88 + ((i * 7 + j * 13) % 5) * 9},${58 + ((i + j) % 4) * 6},${26 + ((i * 3 + j) % 3) * 5})`), d.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace, map.wrapS = map.wrapT = THREE.RepeatWrapping, map.repeat.set(4, 1), map.anisotropy = 8;
  const wing = new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.65, side: THREE.DoubleSide });
  for (const [x, z, turn] of [[19, -26, 0.35], [19, -33, 0.35]]) for (const s of [-1, 1]) {
    const sheet = p.add(new THREE.PlaneGeometry(4.4, 33), wing, [x + s * 2.7, 9, z], [turn, 0.5, 0]);
    sheet.geometry.attributes.uv.array.set([0, 0, 0, 1, 1, 0, 1, 1]);
    p.cyl(0.14, 0.14, 33, white, [x, 9, z], [turn, 0.5, 0]);
  }
  scene.add(g);
  return g;
}

export const spacewalk = {
  id: "spacewalk", watch: true, brisk: 2.2, runsOn: true, period: 58, exposure: 1.05,
  shots: [{ t: 2, len: 9 }, { t: 13, len: 9 }, { t: 25, len: 9 }, { t: 40, len: 11 }],
  text: {
    de: { title: "Außeneinsatz über der Nachtseite", story: [[0, "Schritt ins Nichts", "Die Luke ist offen. Ein Anzug, eine Leine, sonst nichts. Tief unter den Stiefeln schläft die Erde."], [12, "Gewitter von oben", "Blitze flackern in den Wolken. Darüber zucken für Tausendstel Sekunden rote Riesenblitze, bis 90 Kilometer hoch."], [24, "Das Polarlicht", "Teilchen von der Sonne bringen die dünne Luft zum Leuchten. Die Station fliegt fast auf gleicher Höhe."], [36, "Sonnenaufgang", "In Sekunden wird aus Nacht Tag. Das passiert hier oben sechzehnmal am Tag."], [46, "Zurück zur Luke", "Bis zu acht Stunden dauert so ein Einsatz. Viele erzählen danach: Von hier oben sieht man keine Grenzen."]] },
    en: { title: "A spacewalk above the night side", story: [[0, "A step into nothing", "The hatch is open. A suit, a tether, nothing else. Far below the boots the Earth is asleep."], [12, "Thunderstorms from above", "Lightning flickers in the clouds. Above it, for thousandths of a second, giant red sprites flash, up to 90 kilometres high."], [24, "The aurora", "Particles from the Sun make the thin air glow. The station flies almost at the same height."], [36, "Sunrise", "Within seconds night turns to day. Up here that happens sixteen times a day."], [46, "Back to the hatch", "Such a spacewalk lasts up to eight hours. Many say afterwards: from up here you see no borders."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx, random = rand(400), R = 1000, H = 63;
    scene.add(stars(phone ? 3000 : 5000, 3600));
    const uniforms = { uLights: { value: load(phone ? "earth_lights_4k.jpg" : "earth_lights_8k.jpg") }, uDay: { value: load("earth_day_4k.jpg") }, uCloud: { value: load("earth_clouds.webp", false) }, uSun: { value: V(0, -1, 0) }, uTime: { value: 0 }, uStorm: { value: 1 }, uNoise: { value: filmNoise() } };
    const earth = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(R, 256, 160), new THREE.ShaderMaterial({
      uniforms,
      vertexShader: "varying vec2 vUv; varying vec3 vP, vN, vW; void main() { vUv = uv; vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D uLights, uDay, uCloud; uniform vec3 uSun; uniform float uTime, uStorm; varying vec2 vUv; varying vec3 vP, vN, vW; ${FILM}
        float h1(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main() {
          vec3 n = normalize(vN), eye = normalize(cameraPosition - vW);
          float sun = dot(n, uSun), day = smoothstep(-0.06, 0.12, sun), far = length(cameraPosition - vW);
          vec3 w = vec3(noise(vP * 60.0), noise(vP * 60.0 + 9.0), noise(vP * 60.0 + 17.0)) - 0.5;
          float cloud = smoothstep(0.22, 0.75, texture2D(uCloud, vUv).r * 0.8 + (film5(vP * 90.0 + w * 2.0) - 0.45) * 0.9);
          // the towns: the map gives the place, the grain makes streets and quarters of it
          vec3 town = texture2D(uLights, vUv).rgb; float lum = max(town.r, town.g), grain = noise(vP * 900.0) * noise(vP * 2300.0 + 3.0) * 4.0, web = pow(ridge(vP * 420.0 + w), 9.0);
          vec3 lamps = vec3(1.0, 0.62, 0.26) * smoothstep(0.07, 0.75, lum) * (0.25 + 1.9 * grain + web * 1.1) + vec3(0.75, 0.85, 1.0) * smoothstep(0.55, 1.0, lum) * grain * 0.9;
          vec3 col = vec3(0.004, 0.007, 0.014) + texture2D(uDay, vUv).rgb * 0.05;
          col += lamps * 0.8 * (1.0 - cloud * 0.82);
          col += vec3(0.03, 0.04, 0.058) * cloud * (0.3 + 1.1 * film4(vP * 240.0));
          // lightning: cells of cloud that light up from within, one after the other
          vec3 cell = floor(vP * 26.0), in_ = fract(vP * 26.0) - 0.5; float own = h1(cell);
          if (own > 0.62) {
            float beat = floor(uTime * 3.1 + own * 31.0), lucky = step(0.8, h1(cell + beat)), k = fract(uTime * 3.1 + own * 31.0);
            float flick = lucky * exp(-k * 5.0) * (0.6 + 0.4 * sin(k * 60.0));
            vec3 off = vec3(h1(cell + beat + 3.0), h1(cell + beat + 5.0), h1(cell + beat + 7.0)) * 0.5 - 0.25;
            float glow = exp(-dot(in_ - off, in_ - off) * 60.0) + 0.35 * exp(-dot(in_ - off, in_ - off) * 16.0);
            col += vec3(0.62, 0.7, 1.0) * glow * flick * 11.0 * smoothstep(0.15, 0.7, cloud + 0.2) * (0.35 + 1.3 * film4(vP * 260.0)) * uStorm;
          }
          vec3 lit = mix(texture2D(uDay, vUv).rgb, vec3(1.0), cloud * 0.9) * mix(vec3(1.5, 0.6, 0.25), vec3(1.25), smoothstep(0.0, 0.25, sun)) * max(sun + 0.03, 0.0) * 1.6;
          col = mix(col, lit + vec3(0.02, 0.05, 0.12) * day, day);
          // haze towards the rim
          float rim = pow(1.0 - max(dot(n, eye), 0.0), 5.0);
          col += (vec3(0.03, 0.075, 0.06) * (1.0 - day) + vec3(0.2, 0.42, 0.85) * day) * rim * 0.7;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    earth.add(ball);
    earth.position.y = -R - H;
    earth.rotation.set(0, 0, 0);
    scene.add(earth);
    // the air over the edge: for every line of sight, how high above the ground it passes
    const air = new THREE.Mesh(new THREE.SphereGeometry(R + 45, 192, 128), new THREE.ShaderMaterial({
      uniforms: { uSun: uniforms.uSun, uCentre: { value: earth.position }, uTime: uniforms.uTime }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform vec3 uSun, uCentre; varying vec3 vW;
        void main() {
          vec3 d = normalize(vW - cameraPosition), o = cameraPosition - uCentre; float along = max(-dot(o, d), 0.0); vec3 at = o + d * along; float h = length(at) - 1000.0; if (h < -1.0) discard;
          vec3 up = normalize(at); float s = dot(up, uSun), a = acos(clamp(dot(d, uSun), -1.0, 1.0));
          // the thin green line of the night, a red breath above it
          vec3 col = vec3(0.09, 0.26, 0.10) * exp(-pow((h - 14.5) / 1.7, 2.0)) + vec3(0.022, 0.006, 0.008) * exp(-pow((h - 27.0) / 9.0, 2.0)) + vec3(0.02, 0.05, 0.05) * exp(-h / 8.0);
          col *= 1.0 - smoothstep(-0.12, 0.05, s);
          // dawn in layers: red and gold at the ground, white, then blue up to the black
          float dawn = smoothstep(-0.30, 0.02, s) * exp(-a * 1.7);
          vec3 band = vec3(2.4, 0.5, 0.06) * exp(-h / 0.9) + vec3(1.6, 0.8, 0.28) * exp(-pow((h - 1.6) / 1.4, 2.0)) + vec3(0.28, 0.55, 1.2) * exp(-pow((h - 4.2) / 3.2, 2.0)) + vec3(0.05, 0.14, 0.5) * exp(-h / 9.0);
          col += band * dawn * 1.5 + vec3(0.14, 0.35, 0.9) * exp(-h / 3.4) * smoothstep(0.0, 0.25, s);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    air.position.copy(earth.position);
    scene.add(air);
    // curtains of the aurora: sheets that stand on the air some 100 km up, folded along a wide bow ahead
    const uCurtain = { uTime: uniforms.uTime, uOn: { value: 0 }, uNoise: uniforms.uNoise };
    const curtain = (lat, seed, tall) => {
      const cols = 420, rows = 12, at = [], uv = [], index = [];
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, a = (u - 0.5) * 1.1, fold = (noise(u * 9 + seed, seed) - 0.5) * 0.09 + Math.sin(u * 70 + seed) * 0.0035 + Math.sin(u * 23 + seed * 2) * 0.008, b = lat + fold - a * a * 0.12;
        const dir = V(Math.sin(a), Math.cos(b) * Math.cos(a), -Math.sin(b) * Math.cos(a)).normalize();
        for (let j = 0; j <= rows; j++) {
          const h = R + 15 + (j / rows) * tall;
          at.push(dir.x * h, dir.y * h - R - H, dir.z * h), uv.push(u, j / rows);
          if (i < cols && j < rows) { const k = i * (rows + 1) + j; index.push(k, k + 1, k + rows + 1, k + 1, k + rows + 2, k + rows + 1); }
        }
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), shape.setIndex(index);
      const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
        uniforms: { ...uCurtain, uSeed: { value: seed } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform float uTime, uOn, uSeed; varying vec2 vUv; ${FILM}
          void main() {
            float u = vUv.x, h = vUv.y;
            float rays_ = noise(vec3(u * 240.0 + uTime * 0.9, uSeed, uTime * 0.35)) * 0.6 + noise(vec3(u * 700.0 - uTime * 1.7, uSeed + 4.0, uTime * 0.5)) * 0.4;
            float big = smoothstep(0.32, 0.68, film4(vec3(u * 11.0 - uTime * 0.11, uSeed * 3.0, uTime * 0.09)));
            float reach = 0.22 + 0.75 * rays_ * big;
            float body = smoothstep(0.0, 0.035, h) * exp(-h / reach * 2.1);
            vec3 col = mix(vec3(0.16, 1.0, 0.42), vec3(0.75, 0.12, 0.34), smoothstep(0.22, 0.75, h)) + vec3(0.7, 0.25, 0.75) * exp(-h * 40.0) * 0.5;
            float a = body * (0.25 + 1.4 * rays_ * rays_) * big * smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u);
            gl_FragColor = vec4(col * a * uOn * 0.95, 1.0);
            #include <colorspace_fragment>
          }`,
      }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    const veils = [curtain(0.13, 3, 26), curtain(0.19, 8, 30), curtain(0.27, 14, 26)];
    // sprites over the storms ahead
    const reds = Array.from({ length: 9 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteMap(90 + i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      const a = (random() - 0.5) * 0.24, b = 0.25 + random() * 0.07, dir = V(Math.sin(a), Math.cos(b) * Math.cos(a), -Math.sin(b) * Math.cos(a)).normalize();
      s.position.copy(dir).multiplyScalar(R + 11).setY(dir.y * (R + 11) - R - H);
      s.scale.set(17, 34, 1).multiplyScalar(0.8 + random() * 0.7);
      const under = light(26, "rgba(220,230,255,1)", "rgba(90,120,255,0)", "rgba(150,170,255,0.3)");
      under.position.copy(dir).multiplyScalar(R + 1.5).setY(dir.y * (R + 1.5) - R - H);
      under.scale.y = 7;
      scene.add(s, under);
      return { s, under, at: 13 + i * 1.25 + random() * 0.5 };
    });
    station(scene);
    const man = astronaut({ hands: [[-0.42, 1.18, 0.62], [0.4, 0.92, 0.66]], elbows: [[-0.46, 1.32, 0.26], [0.46, 1.12, 0.3]], knees: [[-0.17, 0.56, 0.2], [0.2, 0.62, 0.3]], feet: [[-0.2, 0.14, -0.12], [0.24, 0.24, -0.06]] });
    man.scale.setScalar(0.92);
    // his boots are held by a plate on a boom that is clamped to the truss; in his hand a drill
    const qm = parts(man), steel = new THREE.MeshStandardMaterial({ color: 0x9096a0, roughness: 0.45, metalness: 0.7 }), gold = new THREE.MeshStandardMaterial({ color: 0xc89a20, roughness: 0.55 });
    qm.box(0.62, 0.05, 0.4, steel, [0.02, 0.05, -0.05], [0, 0, 0.14]), qm.box(0.5, 0.09, 0.05, gold, [0.02, 0.17, 0.12], [0, 0, 0.14]);
    qm.rod([0.02, 0.03, -0.05], [0.1, -1.15, -0.15], 0.045, steel), qm.cyl(0.1, 0.1, 0.16, steel, [0.02, -0.02, -0.05], undefined, 20), qm.box(0.34, 0.3, 0.34, steel, [0.1, -1.2, -0.15]);
    qm.box(0.05, 0.19, 0.07, steel, [-0.412, 1.12, 0.73]), qm.cyl(0.045, 0.045, 0.27, gold, [-0.412, 1.225, 0.79], [1.57, 0, 0], 20), qm.cyl(0.013, 0.013, 0.2, steel, [-0.412, 1.225, 1.0], [1.57, 0, 0], 10);
    scene.add(man);
    const cord = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.8 }));
    scene.add(cord);
    const lamps = [-1, 1].map((s) => { const l = light(0.16, "rgba(255,255,255,1)", "rgba(180,210,255,0)", "rgba(220,235,255,0.35)"); l.position.set(s * 0.185, 1.82, 0.1); man.add(l); return l; });
    const work = new THREE.SpotLight(0xe8f0ff, 24, 14, 0.7, 0.6, 1.4);
    man.add(work, work.target);
    work.position.set(0, 1.85, 0.15), work.target.position.set(0, 0.6, 3);
    const fill = new THREE.HemisphereLight(0x5a6c90, 0x6a7080, 1.3), sunny = sunLight(scene, V(0, 0, -1), 0xffffff, 0, phone, 9), polar = new THREE.DirectionalLight(0x50ff90, 0);
    polar.position.set(0, 0.2, -1);
    scene.add(fill, polar);
    mirror(renderer, scene, 0x0a0e18, 0x1a2434, V(0, 0, -1), 0.5);
    // the floodlights of the station
    const flood = new THREE.SpotLight(0xfff0d8, 17, 40, 0.75, 0.8, 1.6);
    flood.position.set(4.5, 4.5, 2.5), flood.target.position.set(-0.2, -1.4, -4.6);
    scene.add(flood, flood.target);
    const sunBall = flare(300, 0xffeed8, 5);
    scene.add(sunBall);
    const noiseOf = sounds(ctx.quiet);
    return {
      bloom: [0.4, 0.45, 0.85],
      watch(now, cam) {
        const t = now;
        uniforms.uTime.value = now;
        // over Europe towards the north-east; about eight times as fast as in truth
        earth.children[0].rotation.set(0, 0, 0);
        const q = earth.children[0].quaternion, lon = THREE.MathUtils.degToRad(-8 + t * 0.55), lat = THREE.MathUtils.degToRad(37 + t * 0.32);
        const here = V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)), north = V(0, 1, 0).addScaledVector(here, -here.y).normalize(), east = V(0, 0, 0).crossVectors(north, here).normalize();
        const ahead = north.clone().multiplyScalar(0.62).addScaledVector(east, 0.78).normalize(), right = V(0, 0, 0).crossVectors(ahead, here).normalize();
        q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, here, ahead.clone().negate()).transpose());
        // the Sun comes up over the edge ahead (the edge lies 20 degrees below the level)
        const rise = -0.72 + 0.62 * ease(t, 27, 47) + Math.max(0, t - 47) * 0.004;
        uniforms.uSun.value.set(-0.17 * Math.cos(rise), Math.sin(rise), -0.98 * Math.cos(rise)).normalize();
        const shown = ease(rise, -0.35, -0.3);
        sunBall.position.copy(uniforms.uSun.value).multiplyScalar(3300);
        sunBall.scale.setScalar(600 + shown * 2600), sunBall.material.opacity = shown;
        sunny.position.copy(uniforms.uSun.value).multiplyScalar(60);
        sunny.intensity = shown * 4.2;
        sunny.color.setRGB(1, 0.62 + 0.36 * ease(rise, -0.33, -0.2), 0.3 + 0.62 * ease(rise, -0.33, -0.18));
        renderer.toneMappingExposure = 1.05 - 0.3 * shown;
        uniforms.uStorm.value = 1 - shown;
        const polarOn = ease(t, 20, 26) * (1 - ease(t, 36, 41));
        uCurtain.uOn.value = polarOn;
        veils.forEach((v) => (v.visible = polarOn > 0.01));
        polar.intensity = polarOn * 0.9;
        for (const { s, under, at } of reds) {
          const age = (t - at) % 11.2, k = t > at && t < 33 ? Math.exp(-age * 2.4) * (age < 0.05 ? age * 20 : 1) : 0;
          s.material.opacity = Math.min(1, k * 1.3), under.material.opacity = Math.min(1, k * 2);
          s.visible = under.visible = k > 0.01;
        }
        // he works, then lets go with one hand and turns towards the light
        const turn = ease(t, 34, 41);
        man.position.set(-0.05 + Math.sin(now * 0.33) * 0.05, -1.5 + Math.sin(now * 0.41) * 0.045, -4.05 + turn * 0.25);
        man.rotation.set(0.24 - turn * 0.1 + Math.sin(now * 0.27) * 0.03, Math.PI - 0.55 + turn * 0.42, 0.12 + Math.sin(now * 0.37) * 0.03);
        const belt = V(0.2, 1, 0).applyEuler(man.rotation).add(man.position);
        cord.geometry.dispose();
        cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([belt, belt.clone().add(V(0.5, -0.25 + Math.sin(now * 0.5) * 0.05, 0.35)), V(1.5, -1.0 + Math.sin(now * 0.4) * 0.08, -3.7), V(2.1, -0.55, -4.1)]), 40, 0.013, 6);
        const tall = cam.aspect < 1, drift = ease(t, 0, 50);
        // first right at his shoulder, then back to take in the station and the aurora; at the end he stands before the rising Sun
        const at = track(t, [[0, [0.95, -0.2, -2.35]], [11, [0.9, 0.75, 0.5]], [25, [0.1, 1.0, 0.9]], [38, [1.35, -0.1, -0.7]], [52, [1.2, -0.3, -1.5]]]), to = track(t, [[0, [-0.2, -0.32, -4.4]], [11, [0.0, -1.1, -4.6]], [25, [0.15, -0.9, -5]], [38, [0.12, -0.72, -4.3]], [52, [0.2, -0.62, -4.3]]]);
        cam.position.set(at[0] + Math.sin(now * 0.17) * 0.05, at[1] + Math.sin(now * 0.23) * 0.03, at[2]);
        lens(cam, tall ? 72 : 56);
        cam.lookAt(to[0], to[1], to[2]);
        cam.rotation.z += Math.sin(now * 0.11) * 0.03 + drift * 0;
        noiseOf.hiss(0.16 + 0.12 * Math.sin(now * 1.7) ** 2, 700); // his own breath, all there is to hear
      },
      dispose: () => noiseOf.stop(),
    };
  },
};

// ---- the way home
// the capsule: a blunt cone 5 m wide; the heat shield lies at y = 0 and points down
function capsule() {
  const g = new THREE.Group(), m = materials(), p = parts(g), c = document.createElement("canvas");
  c.width = c.height = 1024;
  const d = c.getContext("2d"), random = rand(12);
  d.fillStyle = "#4a4a4c", d.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 26; j++) for (let i = 0; i < 64; i++) (d.fillStyle = `rgba(${random() < 0.5 ? "20,20,22" : "150,146,140"},${random() * 0.22})`), d.fillRect(i * 16 + 1, j * 40 + 1, 14, 38);
  // scorched from below
  const soot = d.createLinearGradient(0, 1024, 0, 200);
  soot.addColorStop(0, "rgba(20,12,6,0.85)"), soot.addColorStop(1, "rgba(60,40,24,0)");
  d.fillStyle = soot, d.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) (d.fillStyle = `rgba(20,14,8,${random() * 0.4})`), d.fillRect(random() * 1024, 1024 - random() * 700, 2 + random() * 9, 700);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace, map.wrapS = THREE.RepeatWrapping;
  const tile = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.35 });
  p.add(new THREE.LatheGeometry([[0, 0], [0.9, 0.06], [1.7, 0.24], [2.3, 0.48], [2.5, 0.68]].map(([x, y]) => new THREE.Vector2(x, y)), 72), new THREE.MeshStandardMaterial({ color: 0x3c2c20, roughness: 0.95, side: THREE.DoubleSide }));
  p.add(new THREE.LatheGeometry([[2.5, 0.68], [2.48, 0.82], [0.95, 3.2], [0.86, 3.35], [0.8, 3.7], [0, 3.72]].map(([x, y]) => new THREE.Vector2(x, y)), 72), tile);
  for (const a of [0.5, 1.4, 3.7, 4.6]) {
    const w = p.box(0.42, 0.36, 0.05, m.dark, [Math.sin(a) * 1.9, 1.85, Math.cos(a) * 1.9], [-0.57, a, 0]);
    w.rotation.order = "YXZ";
  }
  return g;
}

// the fire round a body that tears into the air: a bow of glowing gas in front of the shield and a long flaring wake; for a shield 5 m wide
export function plasma(uFire) {
  // the wake: a long sheath that flares past the shoulders of the shield
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 120, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms: uFire, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; varying vec3 vP, vN, vW; ${FILM}
      void main() {
        float k = position.y; vec3 q = vec3(position.x * 1.6, k * 9.0 - uTime * 6.0, position.z * 1.6);
        float r = 2.72 + 0.5 * smoothstep(0.0, 0.05, k) - 1.2 * smoothstep(0.05, 0.4, k) + (noise(q) - 0.5) * (0.35 + 2.4 * k);
        r *= 1.0 - 0.75 * smoothstep(0.6, 1.0, k);
        vP = vec3(position.x, k, position.z); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
        vec4 w = modelMatrix * vec4(position.x * r, -0.35 + k * 46.0, position.z * r, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uTime, uHot; varying vec3 vP, vN, vW; ${FILM}
      void main() {
        float k = vP.y; vec3 q = vec3(vP.x * 2.6, k * 13.0 - uTime * 9.0, vP.z * 2.6);
        float n = film4(q + film4(q * 0.6) * 1.4), thread = pow(ridge(vec3(vP.x * 5.0, k * 5.0 - uTime * 7.0, vP.z * 5.0)), 5.0), face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float a = (smoothstep(0.35, 0.8, n) * 0.8 + thread * 0.7) * exp(-k * 3.2) * (1.0 - 0.55 * face) * (1.0 - 0.85 * face * exp(-k * 14.0)) + exp(-k * 60.0) * 0.9;
        vec3 col = mix(vec3(1.0, 0.22, 0.05), vec3(1.0, 0.62, 0.3), exp(-k * 7.0)) + vec3(0.35, 0.1, 0.4) * exp(-k * 16.0) * (1.0 - face);
        gl_FragColor = vec4(col * a * uHot * 1.5, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  wake.frustumCulled = false;
  // the bow of glowing gas in front of the shield
  const bow = new THREE.Mesh(new THREE.SphereGeometry(3.9, 64, 32, 0, 6.2832, 0, 0.86), new THREE.ShaderMaterial({
    uniforms: uFire, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uTime, uHot; varying vec3 vP, vN, vW; ${FILM}
      void main() {
        float edge = pow(max(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 0.0), 1.6), n = film4(vP * 6.0 + vec3(0.0, uTime * 3.0, 0.0));
        gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.16), vec3(1.0, 0.86, 0.7), edge) * (edge * 1.8 + 0.05) * (0.6 + 0.8 * n) * uHot * 1.5, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  bow.rotation.x = Math.PI, bow.position.y = 3.25, bow.scale.set(0.93, 0.95, 0.93);
  return [wake, bow];
}

const DARK = 26.5;
export const reentry = {
  id: "reentry", watch: true, brisk: 2.2, runsOn: true, period: 61, exposure: 1,
  shots: [{ t: 1.5, len: 8 }, { t: 14, len: 10 }, { t: 27, len: 8 }, { t: 37, len: 12 }],
  text: {
    de: { title: "Der Feuerball nach Hause", story: [[0, "Nur noch eine Viertelstunde", "Die Kapsel kommt vom Mond zurück, elf Kilometer in jeder Sekunde. Zum Bremsen hat sie nur die Luft."], [11, "Im Feuer", "Vor dem Hitzeschild wird das Gas fast halb so heiß wie die Sonne außen. Der Funk reißt ab. Jetzt sind sie allein."], [25, "Stille", "Das Glühen verlischt. Aus Schwarz wird Blau."], [34, "Drei Fallschirme", "Von 40.000 auf 30 Kilometer in der Stunde. Unten wartet das Meer."], [49, "Zu Hause", "Der Hitzeschild ist verkohlt, doch drinnen blieb es kühl. Alle sind heil zurück."]] },
    en: { title: "The fireball home", story: [[0, "Only a quarter of an hour left", "The capsule is coming back from the Moon, eleven kilometres every second. To brake it has nothing but the air."], [11, "Inside the fire", "In front of the heat shield the gas gets almost half as hot as the outside of the Sun. The radio falls silent. Now they are alone."], [25, "Silence", "The glow dies away. Black turns to blue."], [34, "Three parachutes", "From 40,000 to 30 kilometres an hour. Below waits the sea."], [49, "Home", "The heat shield is charred, yet inside it stayed cool. Everyone is back safe and sound."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, random = rand(11), noiseOf = sounds(quiet), m = materials();
    const fill = new THREE.HemisphereLight(0x90a8d0, 0x2a2018, 0.4), sun = V(0.6, 0.55, 0.4).normalize(), key = sunLight(scene, sun, 0xfff0dc, 2.6, phone, 46);
    key.shadow.camera.far = 300, key.shadow.camera.updateProjectionMatrix();
    scene.add(fill);
    mirror(renderer, scene, 0x7090c0, 0x405068, sun);
    // --- far above: night, the bright edge of the Earth, the capsule with its shell of fire and the trail behind
    const high = new THREE.Group();
    scene.add(high);
    high.add(stars(phone ? 2500 : 4000, 3000));
    const earth = livingEarth(900, sun.clone(), phone);
    earth.position.set(-60, -985, -260), earth.rotation.set(0.5, 2.2, 0.2);
    high.add(earth);
    const pod = capsule();
    scene.add(pod);
    const uFire = { uTime: { value: 0 }, uHot: { value: 0 }, uNoise: { value: filmNoise() } };
    const [wake, bow] = plasma(uFire);
    pod.add(wake, bow);
    const blaze = new THREE.PointLight(0xff8a40, 0, 40, 1.4);
    blaze.position.y = -2.5;
    pod.add(blaze);
    const sparks = billows(scene, 60, { glowing: true, sun, sunColour: 0, sky: 0, below: 0 });
    sparks.all.forEach((o) => Object.assign(o, { a: random(), q: random(), c: random() }));
    // --- inside: the wall with its window, straps, lamps, and what burns outside, reckoned ray by ray
    const wallMap = quilt(6, 6, "#b9b7ae", 21);
    wallMap.repeat.set(0.45, 0.45);
    const cabin = new THREE.Group(), p = parts(cabin), shell = new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.85 });
    // panels full of switches, and screens that show how fast and how heavy it is
    const board = (seed) => {
      const c = document.createElement("canvas"), random = rand(seed);
      c.width = 512, c.height = 640;
      const g = c.getContext("2d");
      g.fillStyle = "#33373c", g.fillRect(0, 0, 512, 640), (g.strokeStyle = "#1a1c1f"), (g.lineWidth = 8), g.strokeRect(6, 6, 500, 628);
      for (let y = 26; y < 600; y += 74) {
        g.fillStyle = "#cfd2d4", g.fillRect(26, y, 60 + random() * 90, 5), (g.strokeStyle = "rgba(200,205,210,0.35)"), (g.lineWidth = 2), g.strokeRect(20, y - 8, 472, 66);
        for (let x = 40; x < 480; x += 44) {
          const k = random();
          if (k < 0.55) (g.fillStyle = "#15171a"), g.beginPath(), g.arc(x, y + 32, 13, 0, 6.3), g.fill(), (g.fillStyle = "#d8dadc"), g.fillRect(x - 3.5, y + (random() < 0.5 ? 14 : 30), 7, 20);
          else if (k < 0.8) (g.fillStyle = ["#1e7a3c", "#9a6a14", "#24282c", "#24282c"][Math.floor(random() * 4)]), g.fillRect(x - 15, y + 20, 30, 22), (g.strokeStyle = "#0c0d0f"), g.strokeRect(x - 15, y + 20, 30, 22);
          else (g.fillStyle = "#0d0e10"), g.beginPath(), g.arc(x, y + 32, 16, 0, 6.3), g.fill(), (g.strokeStyle = "#e4e6e8"), (g.lineWidth = 3), g.beginPath(), g.moveTo(x, y + 32), g.lineTo(x + Math.cos(random() * 6) * 13, y + 32 + Math.sin(random() * 6) * 13), g.stroke();
        }
      }
      const map = new THREE.CanvasTexture(c);
      return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 8), map;
    };
    const boards = [5, 6, 7].map((k) => new THREE.MeshStandardMaterial({ map: board(k), roughness: 0.6, metalness: 0.2 })), glass = document.createElement("canvas"), pen = glass.getContext("2d");
    glass.width = 512, glass.height = 400;
    const glassMap = new THREE.CanvasTexture(glass), screen = new THREE.MeshBasicMaterial({ map: glassMap, color: new THREE.Color(1.15, 1.15, 1.15) });
    glassMap.colorSpace = THREE.SRGBColorSpace;
    let told = -1;
    const show = (t) => {
      const step = Math.floor(t * 4);
      if (step === told) return;
      told = step;
      const v = track(t, [[9, 11], [15, 10.4], [20, 6.6], [25, 1.4], [33, 0.16]]), load_ = track(t, [[10, 0.3], [14, 2.2], [18.5, 6.6], [22, 4.2], [26.5, 1.1], [33, 1]]), quiet_ = t > 13.5 && t < DARK;
      (pen.fillStyle = "#04100c"), pen.fillRect(0, 0, 512, 400), (pen.strokeStyle = "rgba(80,255,170,0.16)"), (pen.lineWidth = 1);
      for (let x = 0; x < 512; x += 32) pen.beginPath(), pen.moveTo(x, 0), pen.lineTo(x, 400), pen.stroke();
      for (let y = 0; y < 400; y += 32) pen.beginPath(), pen.moveTo(0, y), pen.lineTo(512, y), pen.stroke();
      (pen.strokeStyle = "#58ffb0"), (pen.lineWidth = 4), pen.beginPath();
      for (let x = 0; x < 512; x += 6) { const at = t - 6 + x / 85, g = track(at, [[10, 0.3], [14, 2.2], [18.5, 6.6], [22, 4.2], [26.5, 1.1], [33, 1]]); if (at <= t) pen.lineTo(x, 380 - g * 24); }
      pen.stroke(), (pen.fillStyle = "#c8ffe4"), (pen.font = "700 92px Consolas, monospace"), pen.fillText(v.toFixed(1), 26, 96), pen.fillText(load_.toFixed(1), 296, 96), (pen.font = "700 34px Consolas, monospace"), (pen.fillStyle = "#7ce0b0"), pen.fillText("km/s", 30, 138), pen.fillText("G", 300, 138);
      (pen.fillStyle = quiet_ ? "#ff7050" : "#58ffb0"), pen.fillText(quiet_ ? "COM  - - -" : "COM  OK", 26, 188), (glassMap.needsUpdate = true);
    };
    const pane = new THREE.Shape(), hole = new THREE.Path(), round = (path, w, h, r) => { path.moveTo(-w + r, -h), path.lineTo(w - r, -h), path.quadraticCurveTo(w, -h, w, -h + r), path.lineTo(w, h - r), path.quadraticCurveTo(w, h, w - r, h), path.lineTo(-w + r, h), path.quadraticCurveTo(-w, h, -w, h - r), path.lineTo(-w, -h + r), path.quadraticCurveTo(-w, -h, -w + r, -h); };
    round(pane, 3, 3.4, 0.1), round(hole, 0.36, 0.52, 0.15), pane.holes.push(hole);
    p.add(new THREE.ExtrudeGeometry(pane, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 24 }), shell, [0, 0, -1.3]);
    const ringShape = new THREE.Shape(), ringHole = new THREE.Path();
    round(ringShape, 0.45, 0.61, 0.2), round(ringHole, 0.36, 0.52, 0.15), ringShape.holes.push(ringHole);
    p.add(new THREE.ExtrudeGeometry(ringShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 24 }), new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.5, metalness: 0.6 }), [0, 0, -1.08]);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832, x = Math.cos(a) * 0.405, y = Math.sin(a) * 0.565; p.cyl(0.011, 0.011, 0.02, m.metal, [Math.sign(x) * Math.min(Math.abs(x) * 1.18, 0.405), Math.sign(y) * Math.min(Math.abs(y) * 1.12, 0.565), -1.01], [1.57, 0, 0], 8); }
    for (const [x, y, w, h] of [[-0.78, 0.55, 0.5, 0.4], [0.8, 0.5, 0.5, 0.55], [-0.8, -0.2, 0.46, 0.75], [0.82, -0.35, 0.46, 0.75], [0, 0.98, 0.8, 0.34], [0, -1.02, 0.9, 0.36]]) { const k = Math.abs(x) > 0.5 ? (y > 0.3 ? 0 : 1) : 2; p.box(w + 0.05, h + 0.05, 0.1, m.dark, [x, y, -1.07]), p.add(new THREE.PlaneGeometry(w, h), y > 0.3 && x > 0.5 ? screen : boards[k], [x, y, -1.012]); }
    for (const s of [-1, 1]) p.add(new THREE.PlaneGeometry(0.46, 0.36), screen, [s * 0.8, 0.1, -1.0]), p.box(0.52, 0.42, 0.07, m.dark, [s * 0.8, 0.1, -1.04]);
    // handles, hoses and nets on the wall
    for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.09, 0.014, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc8b040, roughness: 0.6 }), [s * 0.53, 0.0, -1.03], [0, 0, s > 0 ? -1.57 : 1.57]), p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.62, 1.5, -1), V(s * 0.55, 1.05, -0.94), V(s * 0.66, 0.8, -0.95), V(s * 1.05, 0.78, -0.9)]), 30, 0.022, 10), m.metal, [0, 0, 0])
    const dots = [];
    for (let i = 0; i < 46; i++) {
      const left = i % 2 ? 1 : -1, x = left * (0.62 + random() * 0.34), y = -0.55 + random() * 0.4, c = [0x60ff90, 0xffb040, 0xff5040, 0x70c0ff][Math.floor(random() * 4)];
      dots.push(p.box(0.024, 0.016, 0.02, new THREE.MeshBasicMaterial({ color: c }), [x, y, -0.985]));
    }
    // two in their seats, seen from behind against the light
    const crew = [-1, 1].map((s) => { const g = new THREE.Group(), who = astronaut({ colour: 0xd0602a, stripe: 0x23406c, pack: false, elbows: [[-0.4, 1.2, 0.2], [0.4, 1.2, 0.2]], hands: [[-0.24, 1.06, 0.5], [0.24, 1.06, 0.5]], knees: [[-0.15, 0.86, 0.46], [0.15, 0.86, 0.46]], feet: [[-0.16, 0.45, 0.5], [0.16, 0.45, 0.5]] }), q = parts(g), seat = new THREE.MeshStandardMaterial({ color: 0x3c4046, roughness: 0.9 });
      who.rotation.y = Math.PI, g.add(who);
      q.box(0.5, 0.86, 0.1, seat, [0, 1.16, 0.26]), q.box(0.3, 0.22, 0.09, seat, [0, 1.76, 0.27]);
      for (const x of [-0.14, 0.14]) q.box(0.05, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0xc8b888, roughness: 0.9 }), [x, 1.42, 0.2]);
      g.position.set(s * 0.36, -2.1, -0.38), cabin.add(g); return g; });
    const straps = [-1, 1].map((s) => p.box(0.045, 0.5, 0.01, new THREE.MeshStandardMaterial({ color: 0xb8a878, roughness: 0.9 }), [s * 0.52, 0.95, -0.9]));
    const glowIn = new THREE.PointLight(0xff9040, 0, 8, 1.2), lamp = new THREE.PointLight(0x9ac0ff, 0.5, 5, 1.4);
    glowIn.position.set(0, 0, -1.7), lamp.position.set(0.3, 1.1, 0.2);
    cabin.add(glowIn, lamp);
    scene.add(cabin);
    const view = rays(renderer, scene, `uniform float uHot, uWhite, uBlue;
      vec4 look(vec3 eye, vec3 way, float dither) {
        vec2 s = way.xy / max(-way.z, 0.05); float r = length(s - vec2(0.0, -1.5)), a = atan(s.x, s.y + 1.5);
        // flames stream up past the window
        vec3 q = vec3(a * 5.0, log(r + 0.1) * 5.0 - uTime * 5.5, uTime * 0.4);
        float w = film4(q * 0.7 + 3.0), n = film5(q + vec3(w * 2.0, w * 1.2, 0.0)), thread = pow(ridge(vec3(a * 15.0 + w * 2.0, log(r + 0.1) * 3.0 - uTime * 7.0, 5.0)), 6.0);
        float heat = uHot * (0.25 + 1.5 * smoothstep(0.25, 0.75, n) + 0.9 * thread);
        vec3 fire = vec3(1.25, 0.24, 0.05) * heat + vec3(0.9, 0.62, 0.25) * heat * heat * 0.6 + vec3(0.5, 0.18, 0.5) * thread * uHot * 0.25;
        fire = mix(fire, vec3(2.7, 1.9, 1.25) * (0.1 + 1.15 * n * n + 0.55 * thread), uWhite);
        // glowing crumbs of the heat shield shoot past
        vec2 cell = vec2(a * 14.0, log(r + 0.1) * 2.6 - uTime * 6.5), id = floor(cell), f = fract(cell) - 0.5; float own = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
        if (own > 0.86) fire += vec3(4.0, 2.4, 1.0) * exp(-f.x * f.x * 900.0 - f.y * f.y * 26.0) * (uHot + uWhite);
        // afterwards the sky: from black over deep blue to day, with the white of clouds far below
        float down = smoothstep(0.1, -0.5, s.y + 0.2 * sin(uTime * 0.5));
        float puff = film5(vec3(s * vec2(2.0, 5.0) + vec2(0.0, uTime * 0.05), 2.0));
        vec3 sky = mix(vec3(0.0, 0.004, 0.016), mix(vec3(0.05, 0.17, 0.5), vec3(0.42, 0.62, 0.88), down), uBlue) + vec3(0.5) * smoothstep(0.45, 0.75, puff) * down * uBlue;
        return vec4(sky + fire * 0.62, 0.0);
      }`, { uHot: { value: 0 }, uWhite: { value: 0 }, uBlue: { value: 0 } }, { scale: 0.5 });
    // --- at the end: day over the sea
    const low = new THREE.Group();
    scene.add(low);
    low.add(airSky({ low: 0xb8d0e4, mid: 0x6ea2d6, top: 0x1c4c98, halo: 0xfff0d0, sun, tight: 22, disc: 0.006, clouds: 0.3 }));
    const sea = water(renderer, low, new THREE.CircleGeometry(1390, 64).rotateX(-Math.PI / 2), 0, { deep: 0x06283c, wave: 0.045, size: 512, scale: 0.35, haze: 0xa8c4de, thick: 0.0011 });
    const puffs = billows(low, phone ? 110 : 190, { sun, sunColour: 0xfff4e4, sky: 0xa8c0e0, below: 0x8898b0, fog: 0.0007, fogColour: 0xa8c4de, soft: 1.5 });
    puffs.all.forEach((o, i) => { const bank = i % 14, a = bank * 2.4, d = 190 + bank * 55; Object.assign(o, { x: Math.cos(a) * d + (random() - 0.5) * 120, z: Math.sin(a) * d - 60 + (random() - 0.5) * 120, y: 205 + (bank % 3) * 28 + random() ** 2 * 38, size: 22 + random() * 34, alpha: 0.8, r: 1, g: 1, b: 1 }); });
    const chutes = [0, 1, 2].map((i) => {
      const c = chute(33, 38, (v, k) => (v < 0.2 ? 0xe8602a : k % 2 ? 0xf0f0ec : v > 0.62 ? 0xe8602a : 0xf0f0ec), { gores: 40, gap: 0.62, flat: 0.62 });
      c.scale.setScalar(0.01);
      scene.add(c);
      return c;
    });
    const spray = billows(scene, 90, { sun, sunColour: 0xffffff, sky: 0xb0c8e0, below: 0x90a8bc });
    spray.all.forEach((o) => Object.assign(o, { a: random() * 6.28, q: random(), c: random() }));
    const SPLASH = 48.5;
    // where she floats: a collar of foam and rings that run outwards, so that she lies in the sea and not above it
    const collar = new THREE.Mesh(new THREE.CircleGeometry(16, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uTime: uFire.uTime, uAge: { value: 0 }, uNoise: uFire.uNoise }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 vC; void main() { vC = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime, uAge; varying vec2 vC; ${FILM}
        void main() {
          float r = length(vC), n = film5(vec3(vC * 0.9, uTime * 0.35)), wob = (n - 0.5) * 1.3;
          float foam = smoothstep(1.5 + 1.6 * exp(-uAge * 0.12), 0.0, abs(r - 2.6 + wob * 0.6)) * smoothstep(0.3, 0.62, n);
          float ring = pow(0.5 + 0.5 * sin(r * 2.6 - uTime * 2.4 + wob), 5.0) * smoothstep(16.0, 5.0, r) * 0.16, shade = smoothstep(4.6, 2.2, r) * 0.55;
          float a = clamp(foam * 0.95 + ring + shade, 0.0, 1.0);
          gl_FragColor = vec4(mix(vec3(0.004, 0.02, 0.035), vec3(0.72, 0.82, 0.9), clamp((foam + ring) / max(a, 0.001), 0.0, 1.0)), a * smoothstep(0.0, 0.4, uAge));
          #include <colorspace_fragment>
        }`,
    }));
    collar.position.y = 0.12, collar.renderOrder = 2, collar.visible = false;
    scene.add(collar);
    return {
      bloom: [0.55, 0.55, 0.85],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        const part = t < 11.6 ? 0 : t < 33 ? 1 : 2;
        high.visible = part === 0, cabin.visible = view.mesh.visible = part === 1, low.visible = part === 2, pod.visible = part !== 1;
        chutes.forEach((c) => (c.visible = part === 2));
        spray.mesh.visible = part === 2, sparks.mesh.visible = part === 0;
        scene.fog = null;
        uFire.uTime.value = now;
        collar.visible = t > SPLASH, collar.material.uniforms.uAge.value = t - SPLASH;
        let shake = 0;
        if (part === 0) {
          const hot = ease(t, 3.4, 9.5);
          uFire.uHot.value = hot * (0.94 + 0.06 * Math.sin(now * 43));
          pod.position.set(0, 0, 0);
          pod.rotation.set(-0.5 + Math.sin(now * 0.7) * 0.02, 0.2, -1.0);
          wake.visible = bow.visible = hot > 0.01;
          blaze.intensity = hot * 240;
          key.intensity = 2.6, key.position.copy(sun).multiplyScalar(90), fill.intensity = 0.35;
          earth.rotation.y = 2.2 + t * 0.012;
          const back = V(0, 1, 0).applyEuler(pod.rotation);
          for (const o of sparks.all) {
            const k = (o.q + now * (0.7 + o.c * 0.5)) % 1, d = k * 52;
            o.x = back.x * d + (o.a - 0.5) * (4 + k * 7), o.y = back.y * d + (o.c - 0.5) * (4 + k * 7), o.z = back.z * d + (o.q - 0.5) * (4 + k * 7);
            o.size = 0.03 + o.c * o.c * 0.09, o.alpha = hot * (1 - k), o.heat = 0.95 - k * 0.7;
          }
          sparks.done(cam);
          const u = ease(t, -2, 13), a = 0.5 + u * 1.15, d = (tall ? 21 : 15) - u * 5;
          cam.position.set(Math.sin(a) * d, 1.5 + u * 1.2, Math.cos(a) * d);
          lens(cam, tall ? 58 : 46);
          shake = hot * 0.13;
          cam.lookAt(tremble(now) * shake + back.x * 3.4, 1.2 + tremble(now + 3) * shake + back.y * 3, back.z * 3);
        } else if (part === 1) {
          // orange, then white, then all at once nothing
          const hot = ease(t, 11, 14) * (1 - ease(t, DARK - 1.6, DARK)), white = ease(t, 17.5, 21.5) * (1 - ease(t, DARK - 3, DARK - 1));
          Object.assign(view.uniforms.uHot, { value: hot * (0.8 + 0.5 * white) }), (view.uniforms.uWhite.value = white * 0.85), (view.uniforms.uBlue.value = ease(t, DARK, 33));
          const flick = 0.82 + 0.18 * Math.sin(now * 37) * Math.sin(now * 23);
          glowIn.intensity = (hot * 6 + white * 7) * flick + ease(t, DARK, 33) * 3;
          glowIn.color.setRGB(1, 0.42 + white * 0.5, 0.14 + white * 0.72);
          if (t > DARK - 0.6) glowIn.color.setRGB(0.55, 0.75, 1);
          key.intensity = 0, fill.intensity = 0.1 + 0.18 * ease(t, DARK, 33), lamp.intensity = 0.5;
          shake = (hot * 0.6 + white * 1.1) * 0.02;
          cam.position.set(tremble(now) * shake, 0.05 + tremble(now + 7) * shake, 0.75 - ease(t, 11.6, 33) * 0.35);
          cam.rotation.set(tremble(now + 2) * shake * 0.5, tremble(now + 4) * shake * 0.5, tremble(now + 5) * shake * 0.8);
          lens(cam, tall ? 76 : 60);
          crew.forEach((g, i) => (g.position.y = -2.1 + tremble(now + i * 3) * shake * 0.6, g.rotation.z = tremble(now * 0.6 + i) * shake));
          straps.forEach((s, i) => (s.rotation.z = Math.sin(now * (t > DARK ? 1.4 : 31) + i) * (t > DARK ? 0.05 : 0.14)));
          show(t);
          dots.forEach((d, i) => (d.visible = (now * (1 + (i % 5) * 0.3) + i * 0.37) % 1 > 0.3 || i % 3 === 0));
          cam.updateMatrixWorld();
          view.draw(now, cam);
        } else {
          // the parachutes open in two steps, then she glides down on the sea
          const u = t - 33, open = ease(u, 0.6, 1.8) * 0.42 + ease(u, 3, 4.6) * 0.58, y = Math.max(0, 210 - Math.min(u, 3) * 26 - Math.max(0, u - 3) * 10.6), wet = t > SPLASH;
          const own = t < SPLASH ? 1.2 + 210 * (1 - ease(u, -3, 19)) * 1.0 + 0 * y : -1.3 + Math.sin((t - SPLASH) * 1.6) * 0.35 * Math.exp(-(t - SPLASH) * 0.15);
          uFire.uHot.value = 0, wake.visible = bow.visible = false, blaze.intensity = 0;
          pod.position.set(0, own, 0);
          const sway = Math.sin(now * 0.8) * 0.06;
          pod.rotation.set(sway, 0.3 + t * 0.03, 0.16 + Math.sin(now * 0.63) * 0.05);
          key.intensity = 3, fill.intensity = 1.1, key.position.copy(sun).multiplyScalar(120).add(pod.position), key.target.position.copy(pod.position), key.target.updateMatrixWorld();
          const leave = -0.5 + 17 * 0.035; // (away from the lens)
          chutes.forEach((c, i) => {
            const a = (i / 3) * 6.2832 + 0.4 + now * 0.03, fall = wet ? ease(t, SPLASH + 0.3, SPLASH + 6) : 0;
            // on the water the lines are cut: the wind carries the cloth away, and it goes down into the sea
            const gone = wet ? ease(t, SPLASH + 0.6, SPLASH + 7.5) : 0;
            c.visible = gone < 1;
            c.position.set(-Math.sin(leave) * 70 * gone, own + 3.6 - gone * gone * 52, -Math.cos(leave) * 70 * gone);
            c.rotation.set(Math.sin(a) * (0.36 + fall * 0.95) + sway * 0.6, 0, -Math.cos(a) * (0.36 + fall * 0.95) + Math.sin(now * 0.7 + i) * 0.025);
            const wide = Math.max(0.02, open * (1 + Math.sin(now * 2.1 + i * 2) * 0.02));
            c.scale.set(wide, Math.max(0.05, ease(u, 0, 0.9)) * (1.12 - 0.12 * open), wide);
          });
          for (const o of spray.all) {
            const age = t - SPLASH - o.c * 0.12, v = 5 + o.q * 9;
            o.alpha = age > 0 && age < 3 ? 0.75 * (1 - ease(age, 0.6, 3)) : 0;
            if (!o.alpha) continue;
            const r = 2.2 + age * (2 + o.c * 5);
            o.x = Math.cos(o.a) * r, o.z = Math.sin(o.a) * r, o.y = Math.max(0.1, v * age - 4.9 * age * age), o.size = 0.5 + age * 1.5;
          }
          spray.done(cam);
          puffs.done(cam);
          const a = -0.5 + Math.min(u, 24) * 0.035 + Math.max(0, u - 24) * 0.008, rest = ease(t, SPLASH + 0.5, SPLASH + 8), d = (tall ? 118 - ease(u, 9, 18) * 50 : 92 - ease(u, 9, 18) * 38) - rest * 24, h = Math.max(5, own * 0.93 - 12 + ease(u, 0, 5) * 12) + rest * 3;
          cam.position.set(Math.sin(a) * d, h, Math.cos(a) * d);
          lens(cam, tall ? 62 : 52);
          shake = Math.exp(-Math.abs(u - 3.4) * 1.5) * 0.7;
          cam.lookAt(tremble(now) * shake, own + 24 - ease(u, 10, 19) * 6 - rest * 15, 0);
          sea.draw(now, cam);
        }
        const roar = part === 0 ? ease(t, 4, 11) * 0.35 : part === 1 ? ease(t, 11, 18) * (1 - ease(t, DARK - 1.4, DARK)) : 0;
        noiseOf.rumble(roar, 130), noiseOf.hiss(part === 1 ? roar * 0.8 : part === 2 ? 0.25 : 0, part === 2 ? 500 : 1500);
        noiseOf.hit("open", t, 34.2, { volume: 0.7, pitch: 160, long: 1.4, sharp: 1400 });
        noiseOf.hit("splash", t, SPLASH, { volume: 0.8, pitch: 500, long: 2.2, sharp: 3000 });
      },
      dispose: () => (noiseOf.stop(), view.dispose(), sea.dispose()),
    };
  },
};

// ---- Christmas Eve 1968
const RM = 1737.4;
// the ground under Apollo 8, 1 unit = 1 km: a strip of the far side, one crater upon the other, with the true curve of the Moon and cast shadows
function moonStrip(phone, sun) {
  const nx = phone ? 260 : 340, nz = phone ? 640 : 860, W = 420, L = 940, z0 = 90, high = new Float32Array((nx + 1) * (nz + 1)), tone = new Float32Array(high.length).fill(1), random = rand(1968);
  const X = (i) => { const u = (i / nx) * 2 - 1; return Math.sign(u) * (Math.abs(u) * 0.45 + Math.abs(u) ** 2 * 0.55) * (W / 2); }, Z = (j) => z0 - (j / nz) * L;
  const col = (x) => { let lo = 0, hi = nx; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X(m) <= x) lo = m; else hi = m; } return lo; };
  const row = nx + 1;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X(i), z = Z(j); high[j * row + i] = (noise(x / 70 + 5, z / 70) - 0.5) * 5 + (noise(x / 24, z / 24 + 9) - 0.5) * 1.8 + (noise(x / 7, z / 7) - 0.5) * 0.4; }
  const count = phone ? 2600 : 4200;
  for (let c = 0; c < count; c++) {
    const u = c / count, r = c < 9 ? 30 + random() * 24 : Math.min(26, 1.1 / (1 - u * 0.0 - random() * 0.985) ** 0.72), x = (random() - 0.5) * W, z = z0 - random() * L, fresh = random() ** 2, deep = r * (r > 12 ? 0.13 : 0.3) * (0.3 + 0.7 * fresh);
    const i0 = col(x - r * 1.9), i1 = col(x + r * 1.9) + 1, j0 = Math.max(0, Math.floor(((z0 - z - r * 1.9) / L) * nz)), j1 = Math.min(nz, Math.ceil(((z0 - z + r * 1.9) / L) * nz)), wob = random() * 9;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= Math.min(nx, i1); i++) {
      const dx = X(i) - x, dz = Z(j) - z, d0 = Math.hypot(dx, dz) / r;
      if (d0 > 1.9) continue;
      const d = d0 * (1 + (noise(dx / r * 2.4 + wob, dz / r * 2.4) - 0.5) * 0.22), k = j * row + i;
      if (d < 1) {
        const flat = r > 10 ? Math.min(1, (d * d) * 1.9) : d * d, bowl = (flat - 1) * deep;
        high[k] += bowl + (r > 10 && d > 0.55 ? Math.floor((d - 0.55) * 7) * deep * 0.05 : 0) + (r > 16 && d < 0.2 ? (1 - d / 0.2) * deep * 0.6 : 0);
      }
      if (d < 1) tone[k] *= 1 - 0.34 * (0.3 + 0.7 * fresh) * (1 - d * d); // (little sky, little light down there)
      high[k] += deep * 0.3 * Math.exp(-(((d - 1) / 0.17) ** 2)) + (d > 1 ? deep * 0.12 * Math.max(0, 1.9 - d) : 0);
      if (fresh > 0.8 && d < 1.8) tone[k] += (fresh - 0.8) * 1.1 * Math.max(0, 1.8 - d);
    }
  }
  const at = new Float32Array(high.length * 3), colour = new Float32Array(high.length * 3), index = [];
  // the shadow of the rims: towards the low Sun, step by step
  const flat_ = Math.hypot(sun.x, sun.z), sx = sun.x / flat_, sz = sun.z / flat_, steep = sun.y / flat_;
  const get = (x, z) => { const j = Math.round(((z0 - z) / L) * nz), i = col(x); return j < 0 || j > nz || Math.abs(x) > W / 2 ? -99 : high[j * row + i]; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * row + i, x = X(i), z = Z(j), h = high[k];
    let lit = 1;
    for (let s = 1.4; s < 34 && lit > 0; s *= 1.16) lit = Math.min(lit, 1 - smooth(get(x + sx * s, z + sz * s) - h - steep * s, -0.05, 0.35));
    const far = (x * x + z * z) / (2 * RM);
    at.set([x, h - far, z], k * 3);
    const v = tone[k] * (0.82 + noise(x / 11, z / 11) * 0.36);
    colour.set([v, v, lit], k * 3);
    if (i < nx && j < nz) index.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3)), g.setAttribute("aLook", new THREE.BufferAttribute(colour, 3)), g.setIndex(index), g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uSun: { value: sun }, uNoise: { value: filmNoise() } },
    vertexShader: "attribute vec3 aLook; varying vec3 vN, vP, vLook; void main() { vN = normal; vP = position; vLook = aLook; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uSun; varying vec3 vN, vP, vLook; ${FILM}
      // small craters without end: bowls in cells, three sizes
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float pits(vec2 x) { vec2 i = floor(x), f = fract(x); float h = 0.0;
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)); float s = h2(i + g); vec2 o = vec2(h2(i + g + 7.0), h2(i + g + 13.0)); float r = 0.05 + 0.4 * s * s * s * s, d = length(g + o - f) / r;
          h += (d < 1.0 ? (d * d - 1.0) * 0.5 : 0.0) * r + 0.13 * r * exp(-pow((d - 1.05) / 0.2, 2.0)); }
        return h; }
      float ground(vec2 p) { return pits(p * 0.31) * 0.62 + pits(p * 0.83 + 5.0) * 0.2 + pits(p * 2.3 + 11.0) * 0.05 + (film4(vec3(p * 0.7, 3.0)) - 0.5) * 0.5; }
      void main() {
        float px = length(fwidth(vP.xz)), e = max(0.05, px * 0.8), near = 1.0 - smoothstep(0.35, 2.2, px);
        float h = ground(vP.xz); vec2 slope = (vec2(ground(vP.xz + vec2(e, 0.0)), ground(vP.xz + vec2(0.0, e))) - h) / e * near;
        vec3 n = normalize(normalize(vN) - vec3(slope.x, 0.0, slope.y) * 0.52);
        float lit = max(dot(n, uSun), 0.0) * vLook.z;
        float grain = 0.86 + 0.28 * film4(vec3(vP.xz * 0.9, 1.0)), old = film4(vec3(vP.xz * 0.035, 5.0));
        vec3 col = mix(vec3(0.30, 0.275, 0.25), vec3(0.40, 0.378, 0.35), smoothstep(0.3, 0.7, old)) * vLook.x * grain * (lit * 3.1 + 0.012);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
}

export const earthrise = {
  id: "earthrise", watch: true, brisk: 2.2, runsOn: true, period: 57, exposure: 1.05,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 7 }, { t: 25, len: 10 }, { t: 38, len: 11 }],
  text: {
    de: { title: "Apollo 8: Der Erdaufgang", story: [[0, "Heiligabend 1968", "Drei Menschen umkreisen den Mond, als Erste überhaupt. Unter ihnen nur Krater und Staub."], [12, "Die vierte Runde", "Sie sollen Krater fotografieren, sonst nichts. Dann dreht sich das Raumschiff ein wenig."], [21, "Oh mein Gott, seht doch!", "Über dem grauen Rand geht die Erde auf. William Anders greift nach dem Farbfilm."], [35, "So klein und so blau", "Auf dieser Kugel leben in diesem Moment alle Menschen. Alle bis auf drei."], [46, "Was sie mitbrachten", "Sie flogen los, um den Mond zu erkunden. Entdeckt haben sie die Erde."]] },
    en: { title: "Apollo 8: Earthrise", story: [[0, "Christmas Eve 1968", "Three people circle the Moon, the first ever. Below them nothing but craters and dust."], [12, "The fourth time round", "They are meant to photograph craters, nothing else. Then the spacecraft turns a little."], [21, "Oh my God, look at that!", "Over the grey edge the Earth is rising. William Anders reaches for the colour film."], [35, "So small and so blue", "At this moment all human beings live on this ball. All but three."], [46, "What they brought back", "They set out to explore the Moon. What they discovered was the Earth."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, sun = V(0.86, 0.23, 0.36).normalize(), noiseOf = sounds(quiet);
    const sky = stars(phone ? 1500 : 2500, 3700);
    sky.children[0].material.color.setScalar(0.12);
    scene.add(sky);
    const land = moonStrip(phone, sun);
    land.frustumCulled = false;
    scene.add(land);
    // two degrees wide, four times as wide as the Moon in our sky; lit from the side of the Sun
    const FAR = 3300, earth = livingEarth(FAR * Math.tan(THREE.MathUtils.degToRad(0.97)), V(0.8, 0.5, 0.52).normalize(), phone);
    earth.rotation.set(0.7, 2.6, 1.3);
    earth.userData.uniforms.uDusk.value = 0; // from so far away the edge of night is a soft grey, not a red band
    scene.add(earth);
    // the window of the spacecraft round the picture
    const frame = new THREE.Group(), p = parts(frame), shape = new THREE.Shape(), hole = new THREE.Path();
    shape.moveTo(-4, -5), shape.lineTo(4, -5), shape.lineTo(4, 5), shape.lineTo(-4, 5);
    const w = 0.52, h = 0.86, r = 0.24, frameMap = quilt(5, 5, "#6c6f70", 31), frameSkin = new THREE.MeshStandardMaterial({ map: frameMap, roughness: 0.6, metalness: 0.35 });
    frameMap.repeat.set(0.8, 0.8);
    hole.moveTo(-w + r, -h), hole.lineTo(w - r, -h), hole.quadraticCurveTo(w, -h, w, -h + r), hole.lineTo(w * 0.86, h - r), hole.quadraticCurveTo(w * 0.84, h, w * 0.84 - r, h), hole.lineTo(-w * 0.84 + r, h), hole.quadraticCurveTo(-w * 0.84, h, -w * 0.86, h - r), hole.lineTo(-w, -h + r), hole.quadraticCurveTo(-w, -h, -w + r, -h);
    shape.holes.push(hole);
    p.add(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 20 }), frameSkin, [0, 0, -1.25]);
    // the seal, and the panes themselves: breath, dust and fine scratches in the sunlight
    const seal = new THREE.Shape(hole.getPoints(24)), inner = new THREE.Path(hole.getPoints(24).map((v) => v.clone().multiplyScalar(0.955)));
    seal.holes.push(inner), p.add(new THREE.ExtrudeGeometry(seal, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55 }), [0, 0, -1.2]);
    const pane = document.createElement("canvas"), pg = pane.getContext("2d"), pr = rand(8);
    pane.width = 512, pane.height = 840;
    for (let i = 0; i < 90; i++) { const x = pr() * 512, y = pr() * 840, a = pr() * 6.3, l = 10 + pr() * 90; (pg.strokeStyle = `rgba(255,250,240,${pr() * 0.07})`), (pg.lineWidth = 0.6 + pr()), pg.beginPath(), pg.moveTo(x, y), pg.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l), pg.stroke(); }
    for (let i = 0; i < 260; i++) (pg.fillStyle = `rgba(255,248,235,${pr() * 0.22})`), pg.beginPath(), pg.arc(pr() * 512, pr() * 840, 0.6 + pr() * 1.6, 0, 6.3), pg.fill();
    const breath = pg.createRadialGradient(512, 840, 20, 512, 840, 620);
    breath.addColorStop(0, "rgba(210,220,235,0.2)"), breath.addColorStop(1, "rgba(210,220,235,0)"), (pg.fillStyle = breath), pg.fillRect(0, 0, 512, 840);
    const paneMap = new THREE.CanvasTexture(pane);
    paneMap.colorSpace = THREE.SRGBColorSpace;
    const film = p.add(new THREE.PlaneGeometry(1.06, 1.76), new THREE.MeshBasicMaterial({ map: paneMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0, -1.22]);
    film.castShadow = film.receiveShadow = false;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; p.cyl(0.014, 0.014, 0.02, materials().metal, [Math.cos(a) * 0.62, Math.sin(a) * 0.98, -1.09], [1.57, 0, 0], 10); }
    const cabin = new THREE.PointLight(0xffe0b0, 0.7, 6), rim = new THREE.PointLight(0xffffff, 1.4, 4);
    cabin.position.set(-0.7, 0.8, 0.3), rim.position.set(0.3, -0.5, -1.7);
    frame.add(cabin, rim);
    scene.add(frame);
    const blink = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthTest: false }));
    blink.renderOrder = 99, blink.position.z = -0.3;
    scene.add(blink);
    const eye = V(0, 0, 0), aim = V(0, 0, 0), up = V(0, 1, 0), clicks = [28.4, 31.2, 40];
    return {
      bloom: [0.3, 0.4, 0.92],
      watch(now, cam) {
        // 110 km up; the ground runs past about four times as fast as in truth
        const t = now, z = 40 - t * 6.2, tall = cam.aspect < 1;
        eye.set(0, 0, z);
        const drop = (z * z) / (2 * RM);
        eye.y = 112 - drop;
        // the level edge lies 20 degrees down; look down first, then up to it
        const down = track(t, [[0, -0.86], [10, -0.62], [19, -0.36], [27, -0.325], [38, -0.318], [50, -0.311]]), side = track(t, [[0, 0.3], [18, 0.06], [28, 0], [50, 0]]);
        const tilt = -z / RM;
        aim.set(-Math.sin(side) * Math.cos(down), Math.sin(down), -Math.cos(side) * Math.cos(down)).applyAxisAngle(V(1, 0, 0), tilt * -1).add(eye);
        cam.position.copy(eye);
        cam.up.copy(up);
        const roll = track(t, [[0, 0.22], [14, 0.16], [22, 0.02], [50, 0]]);
        cam.lookAt(aim);
        cam.rotation.z += roll;
        // she rises: from behind the edge to a hand's breadth above it
        const edge = -Math.acos(RM / (RM + 112)) , e = edge - 0.022 + 0.082 * ease(t, 18.5, 41) + Math.max(0, t - 41) * 0.0006;
        const dir = V(0.012, Math.sin(e), -Math.cos(e)).applyAxisAngle(V(1, 0, 0), -tilt);
        earth.position.copy(dir).multiplyScalar(FAR).add(eye);
        earth.children.forEach((c) => (c.frustumCulled = false));
        earth.rotation.z = 1.3 + now * 0.002;
        const zoom = track(t, [[0, tall ? 70 : 52], [18, tall ? 58 : 44], [27, tall ? 22 : 16], [38, tall ? 13.5 : 10], [50, tall ? 8.4 : 6.2]]);
        lens(cam, zoom);
        frame.position.copy(cam.position), frame.quaternion.copy(cam.quaternion);
        frame.visible = t < 24;
        const open = 1 + ease(t, 17, 23.5) * 1.6;
        frame.scale.set((tall ? 0.94 : 1.25) * open, (tall ? 0.94 : 0.86) * open, 1);
        // the shutter
        let dark = 0;
        for (const c of clicks) dark = Math.max(dark, 1 - Math.abs(t - c) / 0.09), noiseOf.hit("click" + c, t, c, { volume: 0.35, pitch: 1800, long: 0.09, sharp: 5000 });
        blink.visible = dark > 0;
        blink.material.opacity = Math.min(1, dark * 1.4);
        blink.quaternion.copy(cam.quaternion), blink.position.copy(cam.position).addScaledVector(aim.sub(eye).normalize(), 0.3);
        noiseOf.hiss(t < 24 ? 0.12 : 0.04, 380);
      },
      dispose: () => noiseOf.stop(),
    };
  },
};
