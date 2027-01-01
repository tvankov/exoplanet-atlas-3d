// People in space: a walk outside the space station from night into sunrise, the fiery way home in a capsule, and the Earth rising over the Moon.
import * as THREE from "three";
import { V, rand, noise, smooth, stars, materials, parts, airSky, sunLight, mirror } from "./kit.js";
import { load, livingEarth } from "./extras.js";
import { light } from "./space.js";
import { billows, rays, water, sounds, chute, flare, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { astronaut } from "./people.js";
import { nightEarth } from "./nightearth.js";
import { iss, yard, surface, orbitRoom } from "./iss.js";
import { dress, braid } from "./suit.js";
import { capsuleShell, cockpit, ocean, parachute, splash, fireball, dayEarth, wisps } from "./orion.js";
import { apolloCabin } from "./apollo.js";

// ---- outside the station
// a red sprite: a flash high above a thunderstorm, some 50 to 90 km up; there for a few thousandths of a second. A red head of
// fine threads that fork upwards, and long tendrils that hang from it and turn violet at their ends
function spriteMap(seed) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d"), random = rand(seed);
  g.globalCompositeOperation = "lighter", g.lineCap = "round";
  const soft = (x, y, rx, ry, a, col) => { g.save(), g.translate(x, y), g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${col},${a})`), q.addColorStop(0.45, `rgba(${col},${a * 0.35})`), q.addColorStop(1, `rgba(${col},0)`), (g.fillStyle = q), g.fillRect(-rx, -rx, rx * 2, rx * 2), g.restore(); };
  // a thread that wanders and forks: from (x, y) towards (dx, dy)
  const thread = (x, y, dx, dy, steps, width, alpha, col, forks) => {
    for (let k = 0; k < steps; k++) {
      const f = 1 - k / steps, nx = x + dx + (random() - 0.5) * 5, ny = y + dy + (random() - 0.5) * 2;
      g.strokeStyle = `rgba(${typeof col === "function" ? col(ny) : col},${alpha * f ** 0.8})`, (g.lineWidth = width * (0.35 + 0.65 * f));
      g.beginPath(), g.moveTo(x, y), g.lineTo(nx, ny), g.stroke(), (x = nx), (y = ny);
      if (forks > 0 && random() < 0.07) thread(x, y, dx + (random() - 0.5) * 4, dy, Math.floor((steps - k) * 0.7), width * 0.7, alpha * f, col, forks - 1);
      if (random() < 0.03) soft(x, y, 4 + width, 4 + width, 0.6 * alpha * f, "255,190,200");
    }
  };
  const groups = 1 + Math.floor(random() * 2.4);
  for (let n = 0; n < groups; n++) {
    const cx = groups === 1 ? 256 : 150 + (212 * n) / (groups - 1) + (random() - 0.5) * 40, cy = 190 + random() * 50, big = 0.75 + random() * 0.35;
    soft(cx, cy - 10, 92 * big, 62 * big, 0.3, "255,30,50"), soft(cx, cy, 34 * big, 40 * big, 0.55, "255,90,100");
    for (let i = 0; i < 16; i++) { const a = (random() - 0.5) * 2.2; thread(cx + (random() - 0.5) * 56 * big, cy - 8, Math.sin(a) * 4, -Math.cos(a) * 4.2, Math.floor((14 + random() * 20) * big), 1.6 + random() * 1.4, 0.55, "255,48,66", 2); }
    for (let i = 0; i < 13; i++) {
      const x = cx + (random() - 0.5) * 80 * big;
      thread(x, cy + 6 + random() * 20, (x - cx) * 0.012, 4.6, Math.floor((24 + random() * 34) * big), 1.4 + random() * 1.8, 0.62, (y) => (y < cy + 90 ? "255,55,85" : y < cy + 160 ? "200,70,170" : "110,90,255"), 1);
    }
    for (let i = 0; i < 40; i++) soft(cx + (random() - 0.5) * 90 * big, cy + (random() - 0.6) * 50 * big, 3 + random() * 4, 4 + random() * 7, 0.35, "255,120,130");
  }
  const map = new THREE.CanvasTexture(c);
  return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 4), map;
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

// a way through knots [[time, [x, y, z]], ...] without halting at them: the speed carries over, only start and end are still
const glide = (t, knots) => {
  const last = knots.length - 1;
  if (t <= knots[0][0]) return knots[0][1];
  if (t >= knots[last][0]) return knots[last][1];
  let i = 1;
  while (t >= knots[i][0]) i++;
  const [t0, a] = knots[i - 1], [t1, b] = knots[i], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  const speed = (j, k) => (j <= 0 || j >= last ? 0 : (knots[j + 1][1][k] - knots[j - 1][1][k]) / (knots[j + 1][0] - knots[j - 1][0]));
  return a.map((v, k) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * speed(i - 1, k) + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * speed(i, k));
};

export const spacewalk = {
  id: "spacewalk", watch: true, brisk: 2.2, runsOn: true, period: 58, exposure: 1.05,
  shots: [{ t: 2, len: 9 }, { t: 13, len: 9 }, { t: 25, len: 9 }, { t: 40, len: 11 }],
  text: {
    de: { title: "Außeneinsatz über der Nachtseite", story: [[0, "Schritt ins Nichts", "Die Luke ist offen. Ein Anzug, eine Leine, sonst nichts. Tief unter den Stiefeln schläft die Erde."], [12, "Gewitter von oben", "Blitze flackern in den Wolken. Darüber zucken für Tausendstel Sekunden rote Riesenblitze, bis 90 Kilometer hoch."], [24, "Das Polarlicht", "Teilchen von der Sonne bringen die dünne Luft zum Leuchten. Die Station fliegt fast auf gleicher Höhe."], [36, "Sonnenaufgang", "In Sekunden wird aus Nacht Tag, und die großen Segel drehen sich zur Sonne. Das passiert hier oben sechzehnmal am Tag."], [46, "Zurück zur Luke", "Bis zu acht Stunden dauert so ein Einsatz. Viele erzählen danach: Von hier oben sieht man keine Grenzen."]] },
    en: { title: "A spacewalk above the night side", story: [[0, "A step into nothing", "The hatch is open. A suit, a tether, nothing else. Far below the boots the Earth is asleep."], [12, "Thunderstorms from above", "Lightning flickers in the clouds. Above it, for thousandths of a second, giant red sprites flash, up to 90 kilometres high."], [24, "The aurora", "Particles from the Sun make the thin air glow. The station flies almost at the same height."], [36, "Sunrise", "Within seconds night turns to day, and the great wings turn to face the Sun. Up here that happens sixteen times a day."], [46, "Back to the hatch", "Such a spacewalk lasts up to eight hours. Many say afterwards: from up here you see no borders."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx, random = rand(400), R = 1000, H = 63;
    scene.add(stars(phone ? 3000 : 5000, 3600));
    // the Milky Way, as the crew see it when the lamps are off
    const band = new THREE.Mesh(new THREE.SphereGeometry(3700, 64, 40), new THREE.MeshBasicMaterial({ map: load(phone ? "milkyway_2k.jpg" : "milkyway.webp"), side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    band.rotation.set(1.05, 2.0, 0.55), (band.renderOrder = -3);
    scene.add(band);
    const { ball, uniforms, settle } = nightEarth(R, phone), earth = new THREE.Group();
    earth.add(ball);
    earth.position.y = -R - H;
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
      const a = 0.035 + (random() - 0.5) * 0.05, b = 0.155 + random() * 0.03, dir = V(Math.sin(a), Math.cos(b) * Math.cos(a), -Math.sin(b) * Math.cos(a)).normalize();
      s.position.copy(dir).multiplyScalar(R + 11).setY(dir.y * (R + 11) - R - H);
      // 60 to 75 km high and wide (one unit here is 6.4 km), over storms some 1000 km ahead
      s.scale.setScalar(9.5 + random() * 2.5);
      const under = light(15, "rgba(220,230,255,1)", "rgba(90,120,255,0)", "rgba(150,170,255,0.3)");
      under.position.copy(dir).multiplyScalar(R + 1.5).setY(dir.y * (R + 1.5) - R - H);
      under.scale.y = 3;
      scene.add(s, under);
      return { s, under, at: 13 + i * 1.25 + random() * 0.5 };
    });
    // the middle of the flashes, for the long look at them
    const storm = reds.reduce((sum, r) => sum.add(r.s.position), V(0, 0, 0)).divideScalar(reds.length);
    const base = iss(phone, -9);
    base.group.position.set(9, -4.5, -5.4);
    scene.add(base.group);
    const pose = { hands: [[-0.42, 1.18, 0.62], [0.4, 0.92, 0.66]], elbows: [[-0.46, 1.32, 0.26], [0.46, 1.12, 0.3]], knees: [[-0.17, 0.56, 0.2], [0.2, 0.62, 0.3]], feet: [[-0.2, 0.14, -0.12], [0.24, 0.24, -0.06]] };
    const man = astronaut({ ...pose, step: phone ? 0.015 : 0.012 });
    man.scale.setScalar(0.92);
    // his boots are held by a plate on a boom that is clamped to the truss; in his hand a drill
    const kitOf = yard(), Q = kitOf.frame;
    // the plate: open ribs, two loops for the toes, two clamps for the heels, a joint below
    Q([0.02, 0.05, -0.05], [0, 0, 0.14], () => {
      kitOf.box("strut", 0.62, 0.035, 0.42, [0, 0, 0], null, 0.01);
      for (const x of [-0.27, -0.09, 0.09, 0.27]) kitOf.box("strut", 0.02, 0.05, 0.4, [x, -0.03, 0], null, 0);
      for (const x of [-0.17, 0.17]) kitOf.hose("rail", [[x - 0.1, 0.02, 0.1], [x - 0.09, 0.13, 0.11], [x, 0.17, 0.115], [x + 0.09, 0.13, 0.11], [x + 0.1, 0.02, 0.1]], 0.014, 24, 10), kitOf.box("dark", 0.13, 0.07, 0.03, [x, 0.05, -0.15], null, 0.006), kitOf.cyl("strut", 0.012, 0.012, 0.03, [x + 0.12, 0.025, -0.16], null, 12);
    });
    kitOf.rod("strut", [0.02, 0.03, -0.05], [0.1, -1.15, -0.15], 0.042, 20), kitOf.cyl("strut", 0.1, 0.1, 0.15, [0.02, -0.03, -0.05], null, 28), kitOf.cyl("rail", 0.108, 0.108, 0.025, [0.02, -0.05, -0.05], null, 28), kitOf.box("strut", 0.34, 0.3, 0.34, [0.1, -1.2, -0.15]);
    for (const y of [-0.35, -0.75]) kitOf.cyl("dark", 0.055, 0.055, 0.05, [0.045 - y * 0.02, y, -0.09], null, 20);
    // the drill with its battery, collar, dial and a cord to the wrist
    const drill = [Math.PI / 2, 0, 0];
    kitOf.box("dark", 0.045, 0.17, 0.06, [-0.412, 1.12, 0.73], [0.12, 0, 0], 0.012), kitOf.box("rail", 0.085, 0.1, 0.2, [-0.412, 1.225, 0.76], null, 0.016), kitOf.cyl("rail", 0.04, 0.046, 0.1, [-0.412, 1.225, 0.9], drill, 28), kitOf.cyl("dark", 0.049, 0.049, 0.02, [-0.412, 1.225, 0.862], drill, 28);
    kitOf.cyl("strut", 0.026, 0.034, 0.06, [-0.412, 1.225, 0.975], drill, 24), kitOf.cyl("strut", 0.011, 0.011, 0.15, [-0.412, 1.225, 1.06], drill, 14), kitOf.cyl("strut", 0.016, 0.016, 0.03, [-0.412, 1.225, 1.125], drill, 6);
    kitOf.box("dark", 0.06, 0.012, 0.07, [-0.412, 1.279, 0.77], null, 0), kitOf.cyl("lamp", 0.006, 0.006, 0.004, [-0.395, 1.287, 0.8], null, 10), kitOf.box("strut", 0.1, 0.07, 0.1, [-0.412, 1.03, 0.72], null, 0.01);
    kitOf.hose("cloth", [[-0.412, 1.0, 0.7], [-0.45, 0.86, 0.6], [-0.36, 0.9, 0.35], [-0.22, 1.02, 0.12]], 0.006, 40, 6);
    // on the back: the frame of the little rescue jets, screws, straps, plugs; at the hip a bag for bolts
    for (const x of [-0.29, 0.29]) kitOf.box("suit", 0.05, 0.62, 0.13, [x, 1.22, -0.33], null, 0.014), kitOf.box("strut", 0.055, 0.05, 0.05, [x, 1.5, -0.4], null, 0.008), kitOf.cyl("dark", 0.009, 0.014, 0.025, [x * 1.09, 1.5, -0.4], [0, 0, Math.PI / 2], 12);
    kitOf.box("suit", 0.6, 0.15, 0.17, [0, 0.93, -0.33], null, 0.02), kitOf.box("dark", 0.09, 0.05, 0.01, [0.16, 0.95, -0.42], null, 0), kitOf.box("strut", 0.2, 0.012, 0.012, [-0.1, 0.93, -0.425], null, 0);
    for (const x of [-0.2, 0.2]) for (const y of [1.02, 1.34, 1.64]) kitOf.cyl("strut", 0.01, 0.01, 0.008, [x, y, -0.422], drill, 6);
    for (const x of [-0.13, 0.13]) kitOf.hose("strut", [[x, 1.65, -0.2], [x * 1.25, 1.66, 0.02], [x * 1.1, 1.5, 0.17], [x * 0.95, 1.38, 0.22]], 0.011, 30, 8);
    kitOf.box("suit", 0.13, 0.2, 0.1, [0.3, 0.88, 0.02], [0, 0.2, 0.08], 0.018), kitOf.ring("strut", 0.03, 0.005, [0.3, 1.0, 0.04], null, 24), kitOf.ring("strut", 0.026, 0.005, [-0.28, 0.98, 0.05], [0, 0.6, 0], 24);
    kitOf.done(man);
    dress(man, pose);
    scene.add(man);
    const cord = new THREE.Mesh(new THREE.BufferGeometry(), braid());
    scene.add(cord);
    // a companion far along the truss: small, but his lamps show how large all this is
    const mate = astronaut({ stripe: 0xdcdad4, step: 0.028, hands: [[-0.34, 1.42, 0.52], [0.36, 1.3, 0.5]], elbows: [[-0.44, 1.3, 0.18], [0.45, 1.2, 0.2]], knees: [[-0.17, 0.6, 0.26], [0.17, 0.56, 0.2]], feet: [[-0.2, 0.2, -0.16], [0.2, 0.14, -0.2]] });
    scene.add(mate);
    const lamps = [-1, 1].map((s) => { const l = light(0.16, "rgba(255,255,255,1)", "rgba(180,210,255,0)", "rgba(220,235,255,0.35)"); l.position.set(s * 0.185, 1.82, 0.1); man.add(l); return l; });
    const work = new THREE.SpotLight(0xe8f0ff, 5, 14, 0.7, 0.8, 1.3);
    man.add(work, work.target);
    work.position.set(0, 1.85, 0.15), work.target.position.set(0, 0.6, 3);
    const fill = new THREE.HemisphereLight(0x34446a, 0x4a4238, 1.0), sunny = sunLight(scene, V(0, 0, -1), 0xffffff, 0, phone, 17), polar = new THREE.DirectionalLight(0x50ff90, 0);
    polar.position.set(0, 0.2, -1);
    scene.add(fill, polar);
    // at sunrise the morning glows back from the air below: without it the whole station would be a black shape before the Sun
    const gold = new THREE.DirectionalLight(0xffb873, 0), beacon = flare(1, 0xdfeaff, 3);
    gold.position.set(0.75, 0.25, 0.6), beacon.material.opacity = 0;
    scene.add(gold, beacon);
    // the box he works on: a pump in its cloth, bolts on the lid
    const job = yard();
    job.box("cloth", 0.95, 1.15, 0.8, [0, 0, 0]), job.box("strut", 1.05, 0.1, 0.9, [0, -0.62, 0]), job.box("hull", 0.8, 0.95, 0.03, [0, 0.02, 0.41], null, 0.008);
    for (const x of [-0.3, 0, 0.3]) for (const y of [-0.34, 0.1, 0.4]) job.cyl("strut", 0.028, 0.028, 0.03, [x, y, 0.435], [Math.PI / 2, 0, 0], 6), job.cyl("strut", 0.045, 0.045, 0.01, [x, y, 0.427], [Math.PI / 2, 0, 0], 20);
    job.grip([-0.52, -0.3, 0.2], [-0.52, 0.3, 0.2], [-1, 0, 0]), job.grip([0.52, -0.3, 0.2], [0.52, 0.3, 0.2], [1, 0, 0]);
    for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) job.rod("strut", [x, -0.65, z], [x * 1.3, -1.3, z], 0.035, 10);
    job.hose("dark", [[0.2, 0.3, -0.4], [0.35, 0.5, -0.8], [0.6, -0.4, -0.9], [0.7, -1.2, -0.6]], 0.035), job.hose("foil", [[0.05, 0.3, -0.4], [0.1, 0.6, -0.8], [0.4, -0.3, -1.0], [0.5, -1.2, -0.7]], 0.03);
    const pump = job.done(new THREE.Group());
    pump.position.set(1.14, -1.08, -5.22), pump.rotation.y = -0.55;
    scene.add(pump);
    const room = orbitRoom(renderer, V(-0.42, 0.62, 0.66)), dawnRoom = orbitRoom(renderer, V(-0.17, 0.1, -0.98));
    scene.environment = room;
    // the floodlights of the station
    const flood = new THREE.SpotLight(0xffecd2, 26, 40, 0.42, 0.9, 1.5), wide = new THREE.SpotLight(0xffecd2, 46, 60, 0.62, 0.9, 1.4);
    flood.position.set(5.4, 3.4, 1.8), flood.target.position.set(-0.6, -1.4, -5.0);
    wide.position.set(9, 1.6, -8), wide.target.position.set(1.5, -9.4, -15.5);
    scene.add(flood, flood.target, wide, wide.target);
    // his golden visor mirrors what is really there: the station, the towns, the aurora, the Sun
    const seen = new THREE.WebGLCubeRenderTarget(phone ? 128 : 384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eyes = new THREE.CubeCamera(0.05, 6000, seen), visor = man.children.find((c) => c.material?.metalness === 1 && c.geometry.type === "SphereGeometry");
    visor.material = new THREE.ShaderMaterial({
      uniforms: { uSeen: { value: seen.texture }, uSun: uniforms.uSun, uShown: base.sunny },
      vertexShader: "varying vec3 vN, vW; void main() { vN = mat3(modelMatrix) * (normal / vec3(1.0, 1.04, 1.06)); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform samplerCube uSeen; uniform vec3 uSun; uniform float uShown; varying vec3 vN, vW;
        void main() {
          vec3 n = normalize(vN), d = normalize(vW - cameraPosition), r = reflect(d, n); float edge = pow(1.0 - max(dot(-d, n), 0.0), 4.0);
          vec3 col = textureCube(uSeen, r).rgb * 2.2 * mix(vec3(1.0, 0.66, 0.26), vec3(1.0), edge) + vec3(0.012, 0.007, 0.002) + vec3(1.0, 0.78, 0.45) * uShown * (14.0 * smoothstep(0.9988, 0.9996, dot(r, uSun)) + 0.5 * pow(max(dot(r, uSun), 0.0), 60.0));
          gl_FragColor = vec4(min(col, vec3(12.0)), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    scene.add(eyes);
    let face = 0, frames = 0;
    const glance = () => {
      // one side of the cube at a time, so that no picture has to wait for it
      if (!eyes.children[0].userData.set) eyes.coordinateSystem = renderer.coordinateSystem, eyes.updateCoordinateSystem(), eyes.children.forEach((c) => (c.userData.set = true));
      if (frames++ > 6 && frames % (phone ? 6 : 3)) return;
      const before = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
      man.localToWorld(eyes.position.set(0, 1.76, 0.12)), eyes.updateMatrixWorld(true);
      man.visible = cord.visible = false, (renderer.shadowMap.autoUpdate = false);
      seen.texture.generateMipmaps = face === 5;
      renderer.setRenderTarget(seen, face), renderer.render(scene, eyes.children[face]), renderer.setRenderTarget(before);
      man.visible = cord.visible = true, (renderer.shadowMap.autoUpdate = auto), (face = (face + 1) % 6);
    };
    const sunBall = flare(300, 0xffeed8, 5);
    scene.add(sunBall);
    const noiseOf = sounds(ctx.quiet);
    return {
      bloom: [0.4, 0.45, 0.85],
      watch(now, cam) {
        const t = now;
        uniforms.uTime.value = now;
        // over Europe towards the east-north-east, on the station's own circle: tilted 51.6 degrees against the equator, so it never
        // comes farther north than that. About eight times as fast as in truth.
        earth.children[0].rotation.set(0, 0, 0);
        const tiltd = THREE.MathUtils.degToRad(51.6), path = (u) => [-0.7803 + Math.atan2(Math.cos(tiltd) * Math.sin(u), Math.cos(u)), Math.asin(Math.sin(tiltd) * Math.sin(u))];
        const u = THREE.MathUtils.degToRad(50.2 + t * 0.5), [lon, lat] = path(u), [lon2, lat2] = path(u + 0.001), q = earth.children[0].quaternion;
        const spot = (lo, la) => V(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)), here = spot(lon, lat);
        const ahead = spot(lon2, lat2).sub(here).normalize(), right = V(0, 0, 0).crossVectors(ahead, here).normalize();
        q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, here, ahead.clone().negate()).transpose());
        // the Sun comes up over the edge ahead (the edge lies 20 degrees below the level)
        const rise = -0.72 + 0.62 * ease(t, 27, 47) + Math.max(0, t - 47) * 0.004;
        uniforms.uSun.value.set(-0.17 * Math.cos(rise), Math.sin(rise), -0.98 * Math.cos(rise)).normalize();
        const shown = ease(rise, -0.35, -0.3);
        sunBall.position.copy(uniforms.uSun.value).multiplyScalar(3300);
        sunBall.scale.setScalar(600 + shown * 1500), sunBall.material.opacity = shown;
        // by night the full Moon behind us gives the light and the shadows, then the Sun takes over
        uniforms.uMoon.value.set(-0.42, 0.62, 0.66).normalize();
        const moonlit = 1 - ease(rise, -0.44, -0.36);
        sunny.position.copy(shown > 0 ? uniforms.uSun.value : uniforms.uMoon.value).multiplyScalar(90);
        sunny.intensity = shown > 0 ? shown * 3.0 : moonlit * 0.95;
        band.material.color.setScalar(0.36 * (1 - shown * 0.93));
        shown > 0 ? sunny.color.setRGB(1, 0.62 + 0.36 * ease(rise, -0.33, -0.2), 0.3 + 0.62 * ease(rise, -0.33, -0.18)) : sunny.color.setRGB(0.66, 0.78, 1);
        base.sunny.value = shown;
        // by day he dims his helmet lamps
        lamps.forEach((l) => (l.material.opacity = 1 - 0.75 * shown)), (work.intensity = 5 * (1 - 0.7 * shown));
        // the wings: flat along the flight through the night, so that the last wisps of air brake them less; before sunrise they
        // turn until their cells look at the Sun
        const sun_ = uniforms.uSun.value, follow = ease(t, 27, 41);
        base.aim(-Math.PI / 2 + (Math.atan2(sun_.y, -sun_.z) - Math.PI / 2) * follow, Math.asin(sun_.x) * follow);
        // the mirror changes when the Sun is up, in the first moment of its rise, while it is still dim
        scene.environment = shown > 0.04 ? dawnRoom : room;
        gold.intensity = shown * 1.5, (fill.intensity = 1 + shown * 0.6);
        renderer.toneMappingExposure = 1.05 - 0.3 * shown;
        uniforms.uStorm.value = 1 - shown;
        const polarOn = ease(t, 20, 26) * (1 - ease(t, 36, 41));
        uCurtain.uOn.value = polarOn;
        veils.forEach((v) => (v.visible = polarOn > 0.01));
        polar.intensity = polarOn * 0.42, (uniforms.uPolar.value = polarOn);
        for (const { s, under, at } of reds) {
          // it strikes, flickers once more and is gone (drawn out so that the eye can catch it)
          const age = (t - at) % 11.2, k = t > at && t < 33 ? (age < 0.04 ? age * 25 : Math.exp(-age * 3.6) + 0.6 * Math.exp(-(((age - 0.3) / 0.05) ** 2))) : 0;
          s.material.opacity = Math.min(1, k * 1.5), s.material.color.setScalar(1 + 1.6 * k), under.material.opacity = Math.min(1, k * 0.35);
          s.visible = under.visible = k > 0.01;
        }
        // he works, then lets go with one hand and turns towards the light
        const turn = ease(t, 34, 41);
        man.position.set(-0.05 + Math.sin(now * 0.33) * 0.05, -1.5 + Math.sin(now * 0.41) * 0.045, -4.05 + turn * 0.25);
        man.rotation.set(0.24 - turn * 0.1 + Math.sin(now * 0.27) * 0.03, Math.PI - 0.55 + turn * 0.42, 0.12 + Math.sin(now * 0.37) * 0.03);
        mate.position.set(6.9 + Math.sin(now * 0.29) * 0.04, -1.75 + Math.sin(now * 0.36 + 1) * 0.04, -6.6), mate.rotation.set(0.3 + Math.sin(now * 0.31) * 0.05, -2.2 + Math.sin(now * 0.19) * 0.12, 0.1);
        const belt = V(0.2, 1, 0).applyEuler(man.rotation).add(man.position);
        cord.geometry.dispose();
        cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([belt, belt.clone().add(V(0.5, -0.25 + Math.sin(now * 0.5) * 0.05, 0.35)), V(1.5, -1.0 + Math.sin(now * 0.4) * 0.08, -3.7), V(2.1, -0.55, -4.1)]), 40, 0.013, 6);
        const tall = cam.aspect < 1;
        // one flight without a stop: behind his shoulder, up over the station, low before the aurora, and with the sunrise far out until all of it hangs above the Earth
        const at = glide(t, [[0, [2.7, 1.0, 0.9]], [9, [5.2, 3.0, 4.6]], [18, [-3.5, 7.5, 12.5]], [27, [-5, 7.5, 18]], [36, [3, 11, 30]], [46, [24, 21, 58]], [57, [66, 40, 112]]]),
          to = [...glide(t, [[0, [-0.3, -0.8, -4.6]], [9, [0.0, -1.7, -6.5]], [18, [3.0, -5.0, -11]], [27, [3.5, -0.5, -16]], [36, [2.0, -4.5, -13]], [46, [2.0, -7.0, -12]], [57, [6.0, -10, -10]]])];
        // for the storms the eye draws them near, as through a long lens: red flashes of 70 km are small from 1000 km away
        const far = ease(t, 13, 16.5) * (1 - ease(t, 21, 24.5));
        lens(cam, ((tall ? 72 : 56) - ease(t, 40, 57) * (tall ? 6 : 8)) * (1 - far * 0.56));
        // (and rise a little, to look over the station at them)
        cam.position.set(at[0] + Math.sin(now * 0.17) * 0.05, at[1] + Math.sin(now * 0.23) * 0.03 + 3 * far, at[2]);
        // (the storms lie ahead, 1000 km off and a little to the right)
        for (let k = 0; k < 3; k++) to[k] += (storm.getComponent(k) - to[k]) * far;
        cam.lookAt(to[0], to[1], to[2]);
        cam.rotation.z += Math.sin(now * 0.11) * 0.03;
        // far out he is only the small light of his lamps
        beacon.position.set(man.position.x, man.position.y + 1.6, man.position.z), (beacon.material.opacity = ease(t, 42, 55)), beacon.scale.setScalar(0.8 + 2.2 * ease(t, 42, 57));
        settle(cam), glance();
        noiseOf.hiss(0.16 + 0.12 * Math.sin(now * 1.7) ** 2, 700); // his own breath, all there is to hear
      },
      dispose: () => (noiseOf.stop(), seen.dispose(), room.dispose(), dawnRoom.dispose()),
    };
  },
};

// ---- the way home
// the capsule: a blunt cone 5 m wide; the heat shield lies at y = 0 and points down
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
  id: "reentry", watch: true, brisk: 2.2, runsOn: true, period: 71.4, exposure: 1,
  shots: [{ t: 1.5, len: 8 }, { t: 13, len: 8 }, { t: 24.4, len: 10 }, { t: 37.4, len: 8 }, { t: 47.4, len: 12 }],
  text: {
    de: { title: "Der Feuerball nach Hause", story: [[0, "Nur noch eine Viertelstunde", "Die Kapsel kommt vom Mond zurück, elf Kilometer in jeder Sekunde. Zum Bremsen hat sie nur die Luft."], [11.5, "Die erste Luft", "Hoch über 100 Kilometern trifft sie auf die ersten Teilchen. Ein blasser violetter Schimmer legt sich um den Schild."], [21.4, "Im Feuer", "Vor dem Hitzeschild wird das Gas fast halb so heiß wie die Sonne außen. Der Funk reißt ab. Jetzt sind sie allein."], [35.4, "Stille", "Das Glühen verlischt. Aus Schwarz wird Blau."], [44.4, "Fallschirme", "Erst zwei kleine Bremsschirme, dann drei große, die sich in Stufen öffnen. Jedes Mal ein Ruck, und sie wird langsamer."], [59.4, "Zu Hause", "Der Hitzeschild ist verkohlt, doch drinnen blieb es kühl. Alle sind heil zurück."]] },
    en: { title: "The fireball home", story: [[0, "Only a quarter of an hour left", "The capsule is coming back from the Moon, eleven kilometres every second. To brake it has nothing but the air."], [11.5, "The first air", "More than 100 kilometres up she meets the first particles. A pale violet shimmer wraps the shield."], [21.4, "Inside the fire", "In front of the heat shield the gas gets almost half as hot as the outside of the Sun. The radio falls silent. Now they are alone."], [35.4, "Silence", "The glow dies away. Black turns to blue."], [44.4, "Parachutes", "First two small braking chutes, then three great ones that open in steps. A jolt each time, and she slows."], [59.4, "Home", "The heat shield is charred, yet inside it stayed cool. Everyone is back safe and sound."]] },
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
    const earth = dayEarth(900, sun.clone(), phone);
    earth.position.set(-60, -985, -260), earth.rotation.set(0.5, 2.2, 0.2);
    high.add(earth);
    const pod = capsuleShell();
    scene.add(pod);
    const uFire = { uTime: { value: 0 }, uHot: { value: 0 }, uStage: { value: 0 }, uNoise: { value: filmNoise() } };
    const fire = fireball(uFire, phone);
    pod.add(fire);
    const blaze = new THREE.PointLight(0xff8a40, 0, 40, 1.4);
    blaze.position.y = -2.5;
    pod.add(blaze);
    const sparks = billows(scene, 60, { glowing: true, sun, sunColour: 0, sky: 0, below: 0 });
    sparks.all.forEach((o) => Object.assign(o, { a: random(), q: random(), c: random() }));
    // --- inside: the cockpit with its window, and what burns outside, reckoned ray by ray
    const cabin = new THREE.Group();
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
    glass.width = 1536, glass.height = 400;
    const glassMap = new THREE.CanvasTexture(glass), screen = new THREE.MeshBasicMaterial({ map: glassMap, color: new THREE.Color(1.15, 1.15, 1.15) });
    glassMap.colorSpace = THREE.SRGBColorSpace;
    let told = -1;
    const show = (t) => {
      const step = Math.floor(t * 4);
      if (step === told) return;
      told = step;
      // three screens side by side on one sheet: how she flies above, what the sensors feel below. Nothing is measured live:
      // peaks and heights as NASA gives them for a return from the Moon, the air outside after the US Standard Atmosphere of 1976
      const SPEED = [[9, 11], [15, 10.4], [20, 6.6], [25, 1.4], [33, 0.16]], LOAD = [[10, 0.3], [14, 2.2], [18.5, 6.6], [22, 4.2], [26.5, 1.1], [33, 1]], HIGH = [[9, 122], [15, 76], [20, 61], [25, 46], [33, 7]], quiet_ = t > 13.5 && t < DARK;
      const high = track(t, HIGH), shieldC = track(t, [[9, 20], [11.6, 500], [15, 2300], [18.5, 2760], [22, 2400], [26.5, 900], [33, 120]]);
      const airC = track(high, [[0, 15], [11, -56.5], [20, -56.5], [32, -44.5], [47, -2.5], [51, -2.5], [61, -24], [71, -56.5], [86, -86], [100, -78], [110, -33], [122, 87]]);
      const hPa = Math.exp(track(high, [[0, 1013], [7, 411], [11, 226], [20, 55], [32, 8.7], [47, 1.1], [61, 0.18], [71, 0.04], [86, 0.0037], [100, 0.0003], [122, 0.00003]].map(([h, p]) => [h, Math.log(p)])));
      const german = ctx.lang !== "en", num = (v, digits = 0) => v.toLocaleString(german ? "de-DE" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
      (pen.fillStyle = "#03090c"), pen.fillRect(0, 0, 1536, 400);
      [[german ? "TEMPO km/s" : "SPEED km/s", num(track(t, SPEED), 1), german ? "HITZESCHILD" : "HEAT SHIELD", num(Math.round(shieldC / 10) * 10) + "°C", shieldC > 1500 ? "#ff6a3c" : "#ffc24a"],
        [german ? "ANDRUCK g" : "LOAD g", num(track(t, LOAD), 1), german ? "KABINE" : "CABIN", "21°C", "#58ffb0"],
        [german ? "HÖHE km" : "ALTITUDE km", num(Math.round(high)), german ? "LUFT AUSSEN" : "AIR OUTSIDE", num(Math.round(airC)) + "°C", "#8fd8ff"]].forEach(([top, a, low, b, colour], i) => {
        const x = i * 512;
        (pen.fillStyle = "#12303c"), pen.fillRect(x + 10, 8, 492, 60), pen.fillRect(x + 10, 196, 492, 60);
        (pen.fillStyle = "#b8e4f6"), (pen.font = "700 46px Consolas, monospace"), pen.fillText(top, x + 26, 54), pen.fillText(low, x + 26, 242);
        (pen.fillStyle = "#eef8ff"), (pen.font = "700 108px Consolas, monospace"), pen.fillText(a, x + 26, 168);
        (pen.fillStyle = colour), pen.fillText(b, x + 26, 352);
      });
      (pen.font = "700 30px Consolas, monospace"), (pen.fillStyle = quiet_ ? "#ff5a3c" : "#58ffb0"), pen.fillText(quiet_ ? (german ? "FUNK ---" : "RADIO ---") : german ? "FUNK OK" : "RADIO OK", 26, 390);
      (pen.fillStyle = "#7f9cac"), pen.fillText(german ? "Werte: NASA, Normatmosphäre" : "NASA, Standard Atmosphere", 538, 390), pen.fillText((german ? "Druck " : "Pressure ") + num(hPa, hPa < 1 ? 3 : hPa < 10 ? 1 : 0) + " hPa", 1050, 390);
      glassMap.needsUpdate = true;
    };
    const { crew, doll } = cockpit(cabin, { screen, boards, renderer });
    const dots = [];
    for (let i = 0; i < 46; i++) {
      const left = i % 2 ? 1 : -1, x = left * (0.55 + random() * 0.26), y = -0.66 + random() * 0.24, c = [0x60ff90, 0xffb040, 0xff5040, 0x70c0ff][Math.floor(random() * 4)];
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: c }));
      dot.position.set(x, y, -1.14), cabin.add(dot), dots.push(dot);
    }
    const straps = [-1, 1].map((s) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.006).translate(0, -0.1, 0), new THREE.MeshStandardMaterial({ color: 0x8c7f5c, roughness: 0.9 }));
      strap.position.set(s * 0.54, 0.64, -0.98), cabin.add(strap);
      return strap;
    });
    // the light of the fire that falls in through the window
    const spill = new THREE.PointLight(0xff8a40, 0, 3.2, 1.6);
    spill.position.set(0, 0.1, -0.82);
    cabin.add(spill);
    const glowIn = new THREE.PointLight(0xff9040, 0, 8, 1.2), lamp = new THREE.PointLight(0x9ac0ff, 0.5, 5, 1.4);
    glowIn.position.set(0, 0, -1.7), lamp.position.set(0.3, 1.1, 0.2);
    const work = new THREE.PointLight(0xfff2dc, 0.7, 4.5, 1.5);
    work.position.set(-0.5, 0.75, 0.35);
    cabin.add(glowIn, lamp, work);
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
    const sea = ocean(low, sun, phone);
    const puffs = billows(low, phone ? 110 : 190, { sun, sunColour: 0xfff4e4, sky: 0xa8c0e0, below: 0x8898b0, fog: 0.0007, fogColour: 0xa8c4de, soft: 1.5 });
    puffs.all.forEach((o, i) => { const bank = i % 14, a = bank * 2.4, d = 190 + bank * 55; Object.assign(o, { x: Math.cos(a) * d + (random() - 0.5) * 120, z: Math.sin(a) * d - 60 + (random() - 0.5) * 120, y: 205 + (bank % 3) * 28 + random() ** 2 * 38, size: 22 + random() * 34, alpha: 0.8, r: 1, g: 1, b: 1 }); });
    const chutes = [0, 1, 2].map((i) => {
      const c = parachute(33, 38, uFire.uTime, i);
      c.scale.setScalar(0.01);
      scene.add(c);
      return c;
    });
    const laid = chutes.map((c) => { const l = c.userData.lay(); l.visible = false; scene.add(l); return l; });
    const drogues = [0, 1].map((i) => {
      const c = parachute(8, 27, uFire.uTime, i + 3);
      scene.add(c);
      return c;
    });
    const mist = wisps(phone ? 300 : 600);
    low.add(mist.points);
    // how fast she falls (metres a second), and from that how high she is at every moment before she strikes the water
    const FALL = [[0, 42], [3, 34], [3.8, 31], [4.5, 20], [5.6, 18], [6.3, 13], [7.4, 12.5], [8.8, 8], [15.5, 8]], HEIGHTS = [];
    for (let i = 155, h = 1.2; i >= 0; i--) (HEIGHTS[i] = h), (h += track(i / 10, FALL) * 0.1);
    const heightAt = (u) => { const x = Math.min(155, Math.max(0, u * 10)), i = Math.floor(x); return HEIGHTS[i] + ((HEIGHTS[Math.min(155, i + 1)] - HEIGHTS[i]) * (x - i)) - Math.min(0, u) * 42; };
    const spray = splash(phone ? 3000 : 6000);
    scene.add(spray.points);
    const SPLASH = 48.5;
    let stage = 0, clock = 0;
    return {
      bloom: [0.55, 0.55, 0.85],
      // for the eye that the visitor turns: over the sea it never goes under the waves, and from a seat one only looks round
      floor: (x, z) => (stage === 2 ? sea.height(x, z, clock) + 2.5 : null),
      seated: () => stage === 1,
      watch(now, cam) {
        // the first stretch runs at half speed, so that one can watch her come into the air
        const t = now < 22 ? now * (11.6 / 22) : now - 10.4, tall = cam.aspect < 1;
        const part = t < 11.6 ? 0 : t < 33 ? 1 : 2;
        (stage = part), (clock = now);
        high.visible = part === 0, cabin.visible = view.mesh.visible = part === 1, low.visible = part === 2, pod.visible = part !== 1;
        chutes.forEach((c) => (c.visible = part === 2)), laid.forEach((l) => (l.visible = false)), drogues.forEach((c) => (c.visible = false));
        spray.points.visible = part === 2, sparks.mesh.visible = part === 0;
        scene.fog = null;
        uFire.uTime.value = now;
        pod.bags.visible = t > SPLASH + 1.6, pod.bags.scale.setScalar(1), pod.bags.children.forEach((b, i) => b.scale.setScalar(Math.max(0.01, ease(t, SPLASH + 1.6 + i * 0.25, SPLASH + 3.4 + i * 0.25))));
        sea.uniforms.uAge.value = t - SPLASH, (sea.uniforms.uTime.value = now);
        pod.char.value = part === 2 ? 1 : 0;
        let shake = 0;
        renderer.toneMappingExposure = part === 1 ? 0.68 - 0.14 * ease(t, 17.5, 21.5) * (1 - ease(t, DARK - 3, DARK - 1)) : 1;
        if (part === 0) {
          const hot = ease(t, 3.4, 9.5);
          uFire.uHot.value = hot * (0.94 + 0.06 * Math.sin(now * 43));
          pod.position.set(0, 0, 0);
          pod.rotation.set(-0.5 + Math.sin(now * 0.7) * 0.02, 0.2, -1.0);
          fire.visible = hot > 0.01, pod.hot.value = hot;
          blaze.intensity = hot * 70;
          key.intensity = 2.6, key.position.copy(sun).multiplyScalar(90), fill.intensity = 0.35;
          earth.rotation.y = 2.2 + t * 0.012;
          earth.position.y = -985 + ease(t, 0, 11.6) * 24;
          uFire.uStage.value = ease(t, 5.2, 9);
          const back = V(0, 1, 0).applyEuler(pod.rotation);
          for (const o of sparks.all) {
            const k = (o.q + now * (0.7 + o.c * 0.5)) % 1, d = k * 52;
            o.x = back.x * d + (o.a - 0.5) * (4 + k * 7), o.y = back.y * d + (o.c - 0.5) * (4 + k * 7), o.z = back.z * d + (o.q - 0.5) * (4 + k * 7);
            o.size = 0.03 + o.c * o.c * 0.09, o.alpha = hot * (1 - k), o.heat = 0.95 - k * 0.7;
          }
          sparks.done(cam);
          const u = ease(t, -2, 13), a = 0.5 + u * 1.15, d = (tall ? 21 : 15) - u * 5 + (1 - ease(t, -1, 6.5)) * 34;
          cam.position.set(Math.sin(a) * d, 1.5 + u * 1.2, Math.cos(a) * d);
          lens(cam, tall ? 58 : 46);
          shake = hot * 0.13;
          cam.lookAt(tremble(now) * shake + back.x * 3.4, 1.2 + tremble(now + 3) * shake + back.y * 3, back.z * 3);
        } else if (part === 1) {
          // orange, then white, then all at once nothing
          const hot = ease(t, 11, 14) * (1 - ease(t, DARK - 1.6, DARK)), white = ease(t, 17.5, 21.5) * (1 - ease(t, DARK - 3, DARK - 1));
          Object.assign(view.uniforms.uHot, { value: hot * (0.62 + 0.16 * white) }), (view.uniforms.uWhite.value = white * 0.42), (view.uniforms.uBlue.value = ease(t, DARK, 33));
          const flick = 0.82 + 0.18 * Math.sin(now * 37) * Math.sin(now * 23);
          glowIn.intensity = (hot * 2.6 + white * 1.6) * flick + ease(t, DARK, 33) * 3;
          glowIn.color.setRGB(1, 0.42 + white * 0.5, 0.14 + white * 0.72);
          if (t > DARK - 0.6) glowIn.color.setRGB(0.55, 0.75, 1);
          spill.color.copy(glowIn.color), (spill.intensity = glowIn.intensity * 0.1), (work.intensity = 0.7 - 0.45 * Math.max(hot, white));
          key.intensity = 0, fill.intensity = 0.1 + 0.18 * ease(t, DARK, 33), lamp.intensity = 0.5;
          shake = (hot * 0.6 + white * 1.1) * 0.02;
          cam.position.set(tremble(now) * shake, 0.05 + tremble(now + 7) * shake, 0.75 + (tall ? 0.3 : 0) - ease(t, 11.6, 33) * 0.35);
          cam.rotation.set(tremble(now + 2) * shake * 0.5, tremble(now + 4) * shake * 0.5, tremble(now + 5) * shake * 0.8);
          lens(cam, tall ? 76 : 60);
          crew.forEach((g, i) => (g.position.y = -2.3 + tremble(now + i * 3) * shake * 0.6, g.rotation.z = tremble(now * 0.6 + i) * shake, g.userData.live(t, now)));
          // weightless at first it drifts, then the air takes hold and it hangs and shakes
          const weigh = ease(t, 12, 15);
          doll.rotation.set(Math.sin(now * 0.9) * 0.5 * (1 - weigh) + tremble(now + 11) * shake * 6, 0, (2.2 + Math.sin(now * 0.6) * 0.6) * (1 - weigh) + Math.sin(now * 2.6) * 0.06 * weigh + tremble(now + 13) * shake * 6);
          straps.forEach((s, i) => (s.rotation.z = Math.sin(now * (t > DARK ? 1.4 : 31) + i) * (t > DARK ? 0.05 : 0.14)));
          show(t);
          dots.forEach((d, i) => (d.visible = (now * (1 + (i % 5) * 0.3) + i * 0.37) % 1 > 0.3 || i % 3 === 0));
          cam.updateMatrixWorld();
          view.draw(now, cam);
        } else {
          // two small chutes brake her first; then the three great ones are pulled out and open in three steps
          const u = t - 33, wet = t > SPLASH;
          const stage = (at, long) => { const x = ease(u, at, at + long); return x + Math.sin(x * Math.PI) * 0.22 * (1 - x * 0.5); };
          const open = 0.05 + stage(3.8, 0.55) * 0.23 + stage(5.6, 0.6) * 0.3 + stage(7.4, 1.1) * 0.42 + (u > 8.5 ? Math.sin((u - 8.5) * 5.5) * 0.07 * Math.exp(-(u - 8.5) * 1.1) : 0);
          const own = t < SPLASH ? heightAt(u) : -1.0 + sea.height(0, 0, now) * ease(t, SPLASH, SPLASH + 1.5) - Math.exp(-(t - SPLASH) * 1.4) * 0.6;
          uFire.uHot.value = 0, fire.visible = false, pod.hot.value = 0, blaze.intensity = 0;
          pod.position.set(0, own, 0);
          // every step is a blow that sets her swinging
          let jolt = 0, swing = 0;
          for (const at of [1, 3.8, 5.6, 7.4]) if (u > at) (jolt += Math.exp(-(u - at) * 3.5)), (swing += Math.sin((u - at) * 4.6) * Math.exp(-(u - at) * 1.3));
          const sway = Math.sin(now * 0.8) * 0.06;
          pod.rotation.set(sway + swing * 0.2, 0.3 + t * 0.03, 0.16 + Math.sin(now * 0.63) * 0.05 + (wet ? 0 : swing * 0.12));
          key.intensity = 3, fill.intensity = 1.1, key.position.copy(sun).multiplyScalar(120).add(pod.position), key.target.position.copy(pod.position), key.target.updateMatrixWorld();
          const leave = -0.5 + 17 * 0.035; // (away from the lens)
          chutes.forEach((c, i) => {
            const a = (i / 3) * 6.2832 + 0.4 + now * 0.03;
            c.visible = !wet && u > 3;
            c.userData.open.value = Math.max(0, open);
            c.position.set(0, own + 3.6, 0);
            const spread = 0.1 + 0.26 * Math.min(1, open);
            c.rotation.set(Math.sin(a) * spread + sway * 0.6, 0, -Math.cos(a) * spread + Math.sin(now * 0.7 + i) * 0.025);
            const wide = (0.3 + 0.7 * Math.min(1.05, open)) * (1 + Math.sin(now * 2.1 + i * 2) * 0.02);
            c.scale.set(wide, Math.max(0.04, ease(u, 3, 3.8)) * (1.12 - 0.12 * Math.min(1, open)), wide);
            // on the water the lines are let go: the cloth falls and comes to lie on the waves, one after the other
            const down = laid[i], v = down.userData.uniforms;
            down.visible = wet;
            if (!wet) return;
            const then = now - (t - SPLASH), was = (i / 3) * 6.2832 + 0.4 + then * 0.03, [toX, toZ] = [[-23, -24], [25, -33], [-1, -60]][i];
            c.position.set(0, -1.0 + 3.6, 0);
            c.rotation.set(Math.sin(was) * 0.36 + Math.sin(then * 0.8) * 0.036, 0, -Math.cos(was) * 0.36 + Math.sin(then * 0.7 + i) * 0.025);
            c.scale.set(1, 1, 1), c.updateMatrix();
            v.uStart.value.copy(c.matrix), v.uTo.value.set(toX, toZ), (v.uAge.value = Math.max(0, t - SPLASH - 0.25 - i * 0.55)), (v.uLow.value = 26);
          });
          drogues.forEach((c, i) => {
            const cut = Math.max(0, u - 3.1), side = i ? 1 : -1;
            c.visible = u > 0.2 && u < 4.6;
            c.position.set(side * cut * 9, own + 3.6 + cut * cut * 22, 0);
            c.rotation.set(Math.sin(now * 3 + i) * 0.05 + swing * 0.1, 0, -side * (0.16 + cut * 0.2));
            c.userData.open.value = ease(u, 0.7, 1.3);
            c.scale.set(1, Math.max(0.05, ease(u, 0.2, 0.9)), 1);
          });
          mist.uniforms.uFast.value = wet ? 0 : Math.max(0, (track(u, FALL) - 8) / 34), (mist.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360)));
          spray.uniforms.uAge.value = t - SPLASH, (spray.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360)));
          puffs.done(cam);
          const a = -0.5 + Math.min(u, 24) * 0.035 + Math.max(0, u - 24) * 0.008, rest = ease(t, SPLASH + 0.5, SPLASH + 8), d = (tall ? 118 - ease(u, 9, 18) * 50 : 92 - ease(u, 9, 18) * 38) - rest * 24, h = Math.max(5, own * 0.93 - 12 + ease(u, 0, 5) * 12) + rest * 11;
          const near_ = 0.6 + 0.4 * ease(u, 2.4, 8); // (close by while she still falls fast)
          cam.position.set(Math.sin(a) * d * near_, h, Math.cos(a) * d * near_);
          lens(cam, tall ? 62 : 52);
          shake = jolt * 0.55;
          cam.lookAt(tremble(now) * shake, own + 24 - ease(u, 10, 19) * 6 - rest * 15 - (1 - ease(u, 2.6, 5)) * 9, 0);
        }
        const roar = part === 0 ? ease(t, 4, 11) * 0.35 : part === 1 ? ease(t, 11, 18) * (1 - ease(t, DARK - 1.4, DARK)) : 0;
        noiseOf.rumble(roar, 130), noiseOf.hiss(part === 1 ? roar * 0.8 : part === 2 ? 0.25 : 0, part === 2 ? 500 : 1500);
        for (const [i, at] of [34, 36.8, 38.6, 40.4].entries()) noiseOf.hit("open" + i, t, at, { volume: 0.7, pitch: 160, long: 1.4, sharp: 1400 });
        noiseOf.hit("splash", t, SPLASH, { volume: 0.8, pitch: 500, long: 2.2, sharp: 3000 });
      },
      dispose: () => (noiseOf.stop(), view.dispose()),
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
  id: "earthrise", watch: true, brisk: 2.2, runsOn: true, again: 6, period: 68, exposure: 1.05,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 7 }, { t: 25, len: 10 }, { t: 38, len: 11 }],
  text: {
    de: { title: "Apollo 8: Der Erdaufgang", story: [[0, "Heiligabend 1968", "Drei Menschen umkreisen den Mond, als Erste überhaupt. Unter ihnen nur Krater und Staub."], [12, "Die vierte Runde", "Sie sollen Krater fotografieren, sonst nichts. Dann dreht sich das Raumschiff ein wenig."], [21, "Oh mein Gott, seht doch!", "Über dem grauen Rand geht die Erde auf. William Anders greift nach dem Farbfilm."], [35, "So klein und so blau", "Auf dieser Kugel leben in diesem Moment alle Menschen. Alle bis auf drei."], [46, "Das Foto", "Anders drückt ab, und „Earthrise“ geht um die Welt. Zum ersten Mal sehen Millionen, wie klein und verletzlich ihre Heimat ist."], [57, "Was sie mitbrachten", "Sie flogen los, um den Mond zu erkunden. Entdeckt haben sie die Erde."]] },
    en: { title: "Apollo 8: Earthrise", story: [[0, "Christmas Eve 1968", "Three people circle the Moon, the first ever. Below them nothing but craters and dust."], [12, "The fourth time round", "They are meant to photograph craters, nothing else. Then the spacecraft turns a little."], [21, "Oh my God, look at that!", "Over the grey edge the Earth is rising. William Anders reaches for the colour film."], [35, "So small and so blue", "At this moment all human beings live on this ball. All but three."], [46, "The photograph", "Anders presses the shutter, and “Earthrise” goes around the world. For the first time millions see how small and fragile their home is."], [57, "What they brought back", "They set out to explore the Moon. What they discovered was the Earth."]] },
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
    const w = 0.52, h = 0.86, r = 0.24, frameSkin = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.66, metalness: 0.35 });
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
    // the rivets: flat heads, evenly spaced all along the edge of the window and sitting on the sheet
    const rim_ = hole.getSpacedPoints(34), head_ = new THREE.SphereGeometry(0.012, 16, 10), steel = materials().metal;
    for (let i = 0; i < 34; i++) {
      const at = rim_[i], along = rim_[(i + 1) % 34].clone().sub(rim_[(i + 33) % 34]), out = new THREE.Vector2(along.y, -along.x).normalize();
      if (out.dot(at) < 0) out.negate();
      const rivet = p.add(head_, steel, [at.x + out.x * 0.062, at.y + out.y * 0.062, -1.104]);
      rivet.scale.z = 0.45, (rivet.castShadow = false);
    }
    const cabin = new THREE.PointLight(0xffe0b0, 0.7, 6), rim = new THREE.PointLight(0xffffff, 1.4, 4);
    cabin.position.set(-0.7, 0.8, 0.3), rim.position.set(0.3, -0.5, -1.7);
    frame.add(cabin, rim);
    scene.add(frame);
    const blink = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthTest: false }));
    blink.renderOrder = 99, blink.position.z = -0.3;
    scene.add(blink);
    const eye = V(0, 0, 0), aim = V(0, 0, 0), up = V(0, 1, 0), clicks = [28.4, 31.2, 40];
    // the whole inside of the capsule, for whoever turns round: it stays with the ship, lit by two small lamps of its own
    const inside = apolloCabin(ctx.renderer);
    scene.add(inside.group, inside.lamps);
    let clock = 0, narrow = 52, away = 0;
    return {
      bloom: [0.3, 0.4, 0.92],
      // (one sits in the ship: dragging looks round, and then the lens is that of the bare eye again)
      seated: () => true,
      level: true,
      turned(cam, yaw, pitch) {
        // (the first pull takes the long lens away: one is back in the cabin, looking with the bare eye)
        away = ease(Math.abs(yaw) + Math.abs(pitch), 0.02, 0.22);
        const tall = cam.aspect < 1, open = 1 + ease(clock, 17, 23.5) * 1.6 * (1 - away);
        if (away > 0) lens(cam, narrow + ((tall ? 76 : 62) - narrow) * away);
        frame.visible = clock < 24 || away > 0.02;
        frame.scale.set((tall ? 0.94 : 1.25 - 0.31 * away) * open, (tall ? 0.94 : 0.86 + 0.08 * away) * open, 1);
        inside.group.visible = away > 0.02; // (seen only by one who turns: else it costs nothing)
        inside.shine(inside.group.visible); (cabin.intensity = 0.7 * (1 - away)), (rim.intensity = 1.4 - 1.22 * away); // (the old lamp by the window would now sit a hand's breadth off the hull)
      },
      watch(now, cam) {
        // 110 km up; the ground runs past about four times as fast as in truth
        // (the ship slows before the built ground could come to an end under the horizon)
        const t = now, z = t < 40 ? 40 - t * 6.2 : -208 - 90 * (1 - Math.exp((40 - t) * (6.2 / 90))), tall = cam.aspect < 1;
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
        // (the first blue shows just as the voice calls out, at 21; clear of the ground a few seconds later)
        const edge = -Math.acos(RM / (RM + 112)) , e = edge + track(t, [[0, -0.012], [18.5, -0.006], [21, 0.011], [23, 0.022], [26, 0.038], [33, 0.058], [41, 0.076]]) + Math.max(0, t - 41) * 0.0006;
        const dir = V(0.012, Math.sin(e), -Math.cos(e)).applyAxisAngle(V(1, 0, 0), -tilt);
        earth.position.copy(dir).multiplyScalar(FAR).add(eye);
        earth.children.forEach((c) => (c.frustumCulled = false));
        earth.rotation.z = 1.3 + now * 0.002;
        const zoom = track(t, [[0, tall ? 70 : 52], [17, tall ? 58 : 44], [21.5, tall ? 28 : 21], [27, tall ? 22 : 16], [38, tall ? 13.5 : 10], [50, tall ? 8.4 : 6.2]]);
        lens(cam, zoom);
        (clock = t), (narrow = zoom);
        frame.position.copy(cam.position), frame.quaternion.copy(cam.quaternion);
        for (const o of [inside.group, inside.lamps]) o.position.copy(cam.position), o.quaternion.copy(cam.quaternion);
        inside.live(t, now);
        frame.visible = t < 24;
        // the dust and scratches on the pane are only seen from close: drawn large by the long lens they looked like snow
        film.material.opacity = 1 - ease(t, 14.5, 18);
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
