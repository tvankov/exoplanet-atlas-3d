// The Moon: the Apollo 11 landing place, the ice crater at the south pole, the far side where Chang'e 4 stands, and the Earth covering the Sun.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, skyBody, mirror, materials, parts, glow, corona } from "./kit.js";
import { tag, livingEarth, satellite } from "./extras.js";

const DUST = { base: [128, 125, 120], spread: 24, stones: 260, pits: 200, regolith: 2600, seed: 12 };

// airless ground under a black sky; o: { sun (direction), sunSize, light, fill, tint, rocks, maps }
function airless(ctx, o) {
  const { renderer, scene, phone, height } = ctx;
  const sun = o.sun.clone().normalize();
  scene.add(stars(phone ? 2200 : 4000), sunDisc(sun, o.sunSize ?? 0.53));
  scene.add(new THREE.HemisphereLight(0x8a93a8, 0x4a4640, o.fill ?? 0.28));
  const light = sunLight(scene, sun, 0xfff3e2, o.light ?? 3, phone);
  const maps = surfaceMaps(o.maps ?? DUST, 280, phone ? 512 : 1024);
  scene.add(ground(height, maps, o.tint, phone));
  const rockMaps = surfaceMaps({ ...(o.maps ?? DUST), stones: 250, pits: 60 }, 1, 512);
  const c = o.rocks ?? 0x8b8780;
  scene.add(stones(height, { count: phone ? 900 : 1800, fine: !phone, near: 1.4, far: 30, small: 0.02, big: 0.12, color: c, sharp: true, maps: rockMaps, seed: 4 }));
  scene.add(stones(height, { count: phone ? 150 : 300, near: 6, far: 90, small: 0.1, big: 0.8, color: c, sharp: true, maps: rockMaps, seed: 9 }));
  scene.add(stones(height, { color: c, sharp: true, maps: rockMaps, count: phone ? 700 : 1500, near: 40, far: 210, spread: 0.9, small: 0.35, big: 2.8, seed: 15 })); // and on into the distance
  return { sun, light, done: () => mirror(renderer, scene, 0x05070d, 0x6b665e, sun) };
}

function lunarModule(scene, height, x, z) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.cyl(1.9, 1.9, 1.5, m.gold, [0, 2, 0], [0, Math.PI / 8, 0], 8); // descent stage
  p.cyl(2, 2, 0.12, m.dark, [0, 2.8, 0], [0, Math.PI / 8, 0], 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    p.rod([c * 1.7, 2.4, s * 1.7], [c * 3.3, 0.2, s * 3.3], 0.09, m.metal);
    p.rod([c * 1.8, 1.4, s * 1.8], [c * 3.1, 0.45, s * 3.1], 0.05, m.metal);
    p.cyl(0.45, 0.5, 0.12, m.gold, [c * 3.35, 0.08, s * 3.35]);
  }
  p.cyl(0.35, 0.65, 0.8, m.dark, [0, 0.9, 0]); // engine bell
  // the ladder stands clear in front of the forward leg, held off by two brackets, under the small porch
  for (let k = 0; k < 9; k++) p.rod([-0.3, 0.55 + k * 0.26, 3.52 - k * 0.15], [0.3, 0.55 + k * 0.26, 3.52 - k * 0.15], 0.025, m.metal);
  for (const x of [-0.32, 0.32]) p.rod([x, 0.5, 3.55], [x, 2.9, 2.17], 0.035, m.metal);
  for (const [y, z] of [[1.15, 3.18], [2.2, 2.57]]) for (const x of [-0.32, 0.32]) p.rod([x, y, z], [0, y - 0.1, z - 0.42], 0.022, m.metal);
  p.box(0.95, 0.06, 0.75, m.dark, [0, 2.9, 1.95]);
  for (const x of [-0.45, 0.45]) p.rod([x, 2.9, 2.28], [x, 3.45, 2.28], 0.02, m.metal), p.rod([x, 3.45, 2.28], [x, 3.45, 1.65], 0.02, m.metal);
  g.position.set(x, height(x, z), z);
  g.rotation.y = 0.5;
  scene.add(g);
}

// how much lower (or higher) the ground is under a foot than under the middle of its machine
const underFoot = (height, x, z, dx, dz) => height(x + dx, z + dz) - height(x, z);

function flag(scene, height, x, z) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.cyl(0.02, 0.02, 2.1, m.metal, [0, 1.05, 0]);
  p.rod([0, 2.08, 0], [1.3, 2.08, 0], 0.015, m.metal);
  const c = document.createElement("canvas");
  c.width = 390;
  c.height = 260;
  const d = c.getContext("2d");
  for (let i = 0; i < 13; i++) (d.fillStyle = i % 2 ? "#f2f0ea" : "#a8232c"), d.fillRect(0, i * 20, 390, 20);
  d.fillStyle = "#1f2f66";
  d.fillRect(0, 0, 170, 140);
  d.fillStyle = "#fff";
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) d.fillRect(12 + k * 28 + (r % 2 ? 14 : 0), 9 + r * 14.5, 5, 5);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.PlaneGeometry(1.3, 0.85, 40, 1); // it hangs from the bar, rippled: there is no wind
  const at = cloth.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 14) * 0.035);
  cloth.computeVertexNormals();
  p.add(cloth, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8 }), [0.66, 1.64, 0]);
  g.position.set(x, height(x, z), z);
  g.rotation.y = -0.4;
  scene.add(g);
}

// bootprints: dark oval marks in a walking line
function prints(scene, height, path) {
  const random = rand(3), mat = new THREE.MeshBasicMaterial({ color: 0x1c1a18, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const shape = new THREE.CircleGeometry(0.1, 16).rotateX(-Math.PI / 2).scale(0.65, 1, 1.5);
  for (const [[x0, z0], [x1, z1]] of path) {
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 0.55), turn = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const side = (i % 2 ? 0.14 : -0.14) + (random() - 0.5) * 0.05;
      const x = x0 + ((x1 - x0) * i) / n + Math.cos(turn) * side, z = z0 + ((z1 - z0) * i) / n - Math.sin(turn) * side;
      const print = new THREE.Mesh(shape, mat);
      print.position.set(x, height(x, z) + 0.012, z);
      print.rotation.y = turn;
      scene.add(print);
    }
  }
}

// Dust thrown by wheels where there is no air: every grain flies a clean arc and drops straight back, no clouds
function wheelDust(scene, count) {
  const at = new Float32Array(count * 3).fill(-999), speed = new Float32Array(count * 3), floor = new Float32Array(count), random = rand(207);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x8f8a82, size: 0.012, transparent: true, opacity: 0.4, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);
  let next = 0;
  const from = new THREE.Vector3(), back = new THREE.Vector3();
  return {
    throw_(car, way, height) {
      for (let k = 0; k < 1; k++) {
        from.set(random() < 0.5 ? -0.64 : 0.64, 0.03, 0.62 * way + (random() - 0.5) * 0.2).applyMatrix4(car.matrixWorld);
        back.set((random() - 0.5) * 0.5, 0, way * (0.25 + random() * 0.9)).applyQuaternion(car.quaternion);
        const i = next++ % count;
        at.set([from.x, from.y, from.z], i * 3);
        speed.set([back.x * 0.5, 0.12 + random() * 0.4, back.z * 0.5], i * 3);
        floor[i] = height(from.x, from.z);
      }
    },
    step(dt) {
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        if (at[k + 1] < -900) continue;
        speed[k + 1] -= 1.62 * dt;
        at[k] += speed[k] * dt, at[k + 1] += speed[k + 1] * dt, at[k + 2] += speed[k + 2] * dt;
        if (at[k + 1] < floor[i]) at[k + 1] = -999;
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

function rover(scene, height, x, z) {
  const g = new THREE.Group(), m = materials(), p = parts(g), wheels = [];
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x05080f, roughness: 0.05, metalness: 0.4, clearcoat: 1 });
  // the warm box in gold foil, its deck with seams and bolts
  p.box(0.92, 0.4, 1.12, m.gold, [0, 0.66, 0]);
  p.box(1.08, 0.06, 1.28, m.white, [0, 0.89, 0]);
  for (let i = -2; i <= 2; i++) p.box(1.06, 0.008, 0.012, m.dark, [0, 0.923, i * 0.25]);
  for (const bx of [-0.5, 0.5]) for (let i = 0; i < 9; i++) p.cyl(0.012, 0.012, 0.014, m.metal, [bx, 0.926, -0.56 + i * 0.14], [0, 0, 0], 8);
  for (const s of [-1, 1]) {
    // a solar wing: a metal frame with its cells set into it, two hinges
    const wing = new THREE.Group(), w = parts(wing);
    w.box(0.98, 0.018, 0.82, m.metal, [s * 0.49, 0, 0]);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) w.box(0.145, 0.008, 0.147, m.panel, [s * (0.095 + i * 0.158), 0.013, (k - 2) * 0.158]);
    for (const hz of [-0.28, 0.28]) w.cyl(0.022, 0.022, 0.09, m.dark, [0, 0, hz], [Math.PI / 2, 0, 0], 10);
    wing.position.set(s * 0.57, 0.93, 0);
    wing.rotation.z = s * 0.2;
    g.add(wing);
    // the wheels: an open rim with spokes and cleats
    for (const k of [-0.6, 0, 0.6]) {
      const wheel = new THREE.Group(), w_ = parts(wheel);
      for (const side of [-0.07, 0.07]) w_.add(new THREE.TorusGeometry(0.185, 0.012, 8, 40), m.metal, [side, 0, 0], [0, Math.PI / 2, 0]);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.2832;
        w_.box(0.17, 0.014, 0.022, m.dark, [0, Math.cos(a) * 0.195, Math.sin(a) * 0.195], [a, 0, 0]);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        w_.rod([s * 0.03, 0, 0], [-s * 0.01, Math.cos(a) * 0.18, Math.sin(a) * 0.18], 0.008, m.metal);
      }
      w_.cyl(0.05, 0.05, 0.19, m.dark, [0, 0, 0], [0, 0, Math.PI / 2], 16);
      w_.cyl(0.022, 0.022, 0.21, m.metal, [0, 0, 0], [0, 0, Math.PI / 2], 10);
      wheel.position.set(s * 0.64, 0.2, k);
      g.add(wheel);
      wheels.push(wheel);
      p.cyl(0.04, 0.04, 0.06, m.metal, [s * 0.53, 0.2, k], [0, 0, Math.PI / 2], 12);
    }
    // the rocking arms that carry the wheels over stones
    p.rod([s * 0.52, 0.2, 0.6], [s * 0.52, 0.45, 0.28], 0.028, m.metal);
    p.rod([s * 0.52, 0.2, 0], [s * 0.52, 0.45, 0.28], 0.028, m.metal);
    p.rod([s * 0.52, 0.45, 0.28], [s * 0.52, 0.55, -0.1], 0.03, m.metal);
    p.rod([s * 0.52, 0.2, -0.6], [s * 0.52, 0.55, -0.1], 0.028, m.metal);
    p.rod([s * 0.52, 0.55, -0.1], [s * 0.44, 0.62, -0.1], 0.04, m.dark);
  }
  // the mast with two panorama cameras and the two for finding the way
  p.cyl(0.028, 0.04, 0.72, m.white, [0.2, 1.27, 0.4]);
  p.box(0.46, 0.09, 0.11, m.white, [0.2, 1.66, 0.4]);
  for (const [dx, r] of [[-0.18, 0.042], [-0.065, 0.028], [0.065, 0.028], [0.18, 0.042]]) {
    p.cyl(r, r, 0.07, m.metal, [0.2 + dx, 1.66, 0.32], [Math.PI / 2, 0, 0], 20);
    p.cyl(r * 0.7, r * 0.7, 0.012, lens, [0.2 + dx, 1.66, 0.282], [Math.PI / 2, 0, 0], 20);
  }
  // the dish to the relay satellite, the radar box underneath, the arm with its instrument
  p.rod([-0.25, 0.9, 0.35], [-0.25, 1.3, 0.35], 0.022, m.metal);
  p.add(new THREE.SphereGeometry(0.22, 32, 10, 0, 6.2832, 0, 0.75), m.white, [-0.25, 1.52, 0.35], [2.5, 0.3, 0]);
  p.rod([-0.25, 1.36, 0.35], [-0.33, 1.47, 0.2], 0.006, m.dark);
  p.box(0.5, 0.07, 0.3, m.foil, [0, 0.42, 0.5]);
  p.rod([-0.2, 0.55, -0.56], [-0.3, 0.45, -0.86], 0.022, m.metal);
  p.rod([-0.3, 0.45, -0.86], [-0.16, 0.34, -0.96], 0.018, m.metal);
  p.cyl(0.05, 0.05, 0.08, m.dark, [-0.16, 0.32, -0.97]);
  p.rod([0.4, 0.92, -0.5], [0.46, 1.5, -0.58], 0.006, m.metal);
  g.position.set(x, height(x, z) - 0.03, z);
  g.rotation.y = -0.7;
  scene.add(g);
  return { g, wheels };
}

// what the crew of Apollo 11 set up: the laser mirror, the seismometer with its wings, the television camera
function instruments(scene, height) {
  const m = materials();
  const place = (x, z, build) => {
    const g = new THREE.Group();
    build(parts(g));
    g.position.set(x, height(x, z), z);
    scene.add(g);
  };
  place(8.4, -4.6, (p) => {
    p.cyl(0.28, 0.32, 0.45, m.gold, [0, 0.3, 0]);
    for (const s of [-1, 1]) p.box(0.9, 0.02, 0.55, m.panel, [s * 0.75, 0.42, 0], [0, 0, s * 0.3]);
    p.rod([0, 0.5, 0], [0.1, 1.3, 0], 0.012, m.metal);
  });
  place(-3.5, -3.2, (p) => {
    for (const k of [0, 2.1, 4.2]) p.rod([0, 1.0, 0], [Math.cos(k) * 0.4, 0, Math.sin(k) * 0.4], 0.018, m.metal);
    p.box(0.22, 0.2, 0.3, m.white, [0, 1.12, 0]);
    p.cyl(0.07, 0.08, 0.14, m.dark, [0, 1.12, -0.2], [Math.PI / 2, 0, 0]);
  });
}

function lander(scene, height, x, z) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(1.8, 1.1, 1.8, m.gold, [0, 1.3, 0]);
  p.cyl(0.9, 0.9, 0.1, m.white, [0, 1.92, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78, c = Math.cos(a), s = Math.sin(a);
    const low = underFoot(height, x, z, c * 2.1, s * 2.1);
    p.rod([c * 1.1, 1.5, s * 1.1], [c * 2.1, low + 0.06, s * 2.1], 0.06, m.metal);
    p.cyl(0.25, 0.3, 0.1, m.metal, [c * 2.1, low + 0.01, s * 2.1]);
  }
  for (const s of [-1, 1]) p.box(1.6, 0.03, 0.9, m.panel, [s * 1.75, 1.95, 0], [0, 0, s * 0.3]);
  p.rod([0.4, 1.9, 0.4], [0.4, 2.8, 0.4], 0.03, m.metal);
  p.add(new THREE.SphereGeometry(0.25, 24, 12, 0, 6.3, 0, 1.2), m.white, [0.4, 2.85, 0.4], [2.6, 0, 0]);
  g.position.set(x, height(x, z), z);
  scene.add(g);
}

// Armstrong as he stood there: the white suit, the pack on his back, the gold visor, and the camera on its bracket on
// his chest (he did not hold it to the eye: he turned his whole body towards what he wanted to take)
// The mirror being aimed at: a flash comes down from the Earth, lights up its hundred corner cubes and goes back, 1.25 s each way as light
// needs, while a clock beside it counts. In the empty sky a real beam could not be seen, and the way is drawn far shorter than it is.
function laser(scene, at, up, lang) {
  const m = materials(), tray = new THREE.Group(), p = parts(tray), FAR = 690;
  // the reflector as it stands there: a tray of 10 × 10 glass cubes on short legs, tilted towards the Earth
  tray.position.copy(at);
  tray.quaternion.setFromUnitVectors(V(0, 1, 0), up);
  p.box(0.86, 0.09, 0.86, m.gold, [0, 0, 0]);
  p.box(0.8, 0.02, 0.8, m.dark, [0, 0.055, 0]);
  for (const [x, z] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) p.cyl(0.018, 0.018, 0.34, m.metal, [x, -0.17, z]);
  const glass = [], cube = new THREE.CylinderGeometry(0.03, 0.03, 0.024, 6);
  for (let i = 0; i < 10; i++)
    for (let k = 0; k < 10; k++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xcfe0ee, metalness: 1, roughness: 0.04, emissive: 0x5dff7a, emissiveIntensity: 0 });
      const c = new THREE.Mesh(cube, mat);
      c.position.set((i - 4.5) * 0.074, 0.08, (k - 4.5) * 0.074);
      tray.add(c);
      glass.push([mat, Math.hypot(i - 4.5, k - 4.5)]);
    }
  scene.add(tray);
  const g = new THREE.Group();
  g.position.copy(at).addScaledVector(up, 0.1);
  g.quaternion.copy(tray.quaternion);
  const paint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ray = (near, far, mat) => new THREE.Mesh(new THREE.CylinderGeometry(far, near, FAR, 16, 1, true).translate(0, FAR / 2, 0), mat);
  g.add(ray(0.012, 0.5, paint(0x9dffb4, 0.5)), ray(0.07, 2.4, paint(0x2fe05a, 0.13)));
  const spot = () => glow(1, [[0, "rgba(240,255,240,1)"], [0.14, "rgba(130,255,160,0.95)"], [0.4, "rgba(50,230,100,0.3)"], [1, "rgba(30,200,80,0)"]]);
  // the flash: a bright head with a fading tail behind it
  const tail = Array.from({ length: 12 }, () => spot());
  g.add(...tail);
  const burst = spot();
  burst.position.y = 0.05;
  const rings = [0, 1, 2].map(() => new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), paint(0x8dffa8, 0)));
  for (const r of rings) r.material.side = THREE.DoubleSide;
  g.add(burst, ...rings);
  const lamp = new THREE.PointLight(0x5dff7a, 0, 14, 1.6);
  lamp.position.y = 0.7;
  g.add(lamp);
  // where it comes from and goes to
  const home = spot();
  home.position.copy(up).multiplyScalar(700);
  // the clock
  const sheet = document.createElement("canvas");
  sheet.width = 640, sheet.height = 200;
  const ctx = sheet.getContext("2d"), face = new THREE.CanvasTexture(sheet);
  face.colorSpace = THREE.SRGBColorSpace;
  const clock = new THREE.Sprite(new THREE.SpriteMaterial({ map: face, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  clock.position.copy(at).add(V(-0.75, 1.9, 0.4));
  clock.scale.set(2.1, 0.66, 1);
  let written = "";
  const write = (big, small) => {
    if (written === big + small) return;
    written = big + small;
    ctx.clearRect(0, 0, 640, 200);
    ctx.fillStyle = "rgba(6,20,14,0.82)";
    ctx.strokeStyle = "#5dff7a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(4, 4, 632, 192, 28);
    ctx.fill(), ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#eafff0";
    ctx.font = "700 92px system-ui, sans-serif";
    ctx.fillText(big, 320, 108);
    ctx.fillStyle = "#8dffa8";
    ctx.font = "44px system-ui, sans-serif";
    ctx.fillText(small, 320, 168);
    face.needsUpdate = true;
  };
  const seconds = (t) => `${t.toFixed(1).replace(".", lang === "de" ? "," : ".")} s`;
  const words = lang === "de" ? ["Blitz unterwegs zum Mond", "auf dem Rückweg zur Erde", "= 384.000 km entfernt"] : ["flash on its way to the Moon", "on its way back to the Earth", "= 384,000 km away"];
  scene.add(g, home, clock);
  g.traverse((o) => (o.frustumCulled = false));
  g.visible = home.visible = clock.visible = false;
  let from = null;
  return (now, on) => {
    g.visible = home.visible = clock.visible = !!on;
    if (!on) {
      for (const [mat] of glass) mat.emissiveIntensity = 0;
      return (from = null);
    }
    from ??= now;
    const t = (now - from) % 4.4; // down, up, then the result stays a moment
    const down = t < 1.25, flying = t < 2.5, u = down ? 1 - t / 1.25 : (t - 1.25) / 1.25;
    tail.forEach((s, i) => {
      // behind the head: where it was a moment ago
      const v = Math.min(1, Math.max(0, down ? u + i * 0.022 : u - i * 0.022)), far = FAR * v * v * v;
      s.visible = flying;
      s.position.y = far;
      s.scale.setScalar((0.55 + far * 0.028) * (1 - i / 14));
      s.material.opacity = 1 - i / 12;
    });
    const hit = t - 1.25, lit = hit >= 0 ? Math.exp(-hit * 2.2) : 0;
    for (const [mat, d] of glass) mat.emissiveIntensity = hit >= 0 ? 2.4 * Math.exp(-Math.max(0, hit - d * 0.035) * 3) * (hit > d * 0.035 ? 1 : 0) : 0;
    burst.scale.setScalar(0.3 + lit * 2.6);
    burst.material.opacity = lit;
    lamp.intensity = lit * 14;
    rings.forEach((r, i) => {
      const age = hit - i * 0.16;
      r.material.opacity = age > 0 ? Math.max(0, 0.9 - age * 0.9) : 0;
      r.scale.setScalar(0.4 + Math.max(0, age) * 3.2);
    });
    const back = t >= 2.5 ? Math.exp(-(t - 2.5) * 2) : 0;
    home.scale.setScalar(16 + back * 90);
    home.material.opacity = back;
    write(seconds(Math.min(2.5, t)), t < 1.25 ? words[0] : t < 2.5 ? words[1] : words[2]);
  };
}
function astronaut(scene, height, x, z, turn) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  const suit = new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.85 });
  const visor = new THREE.MeshStandardMaterial({ color: 0xd9a63a, roughness: 0.08, metalness: 1 });
  const at = (dx, dz) => height(x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)) - height(x, z);
  const limb = (a, b, r) => {
    p.rod(a, b, r, suit);
    for (const end of [a, b]) p.add(new THREE.SphereGeometry(r, 12, 10), suit, end);
  };
  for (const side of [-1, 1]) {
    const low = at(side * 0.17, 0);
    p.box(0.17, 0.13, 0.34, suit, [side * 0.17, low + 0.03, 0.05]); // boot, pressed a little into the dust
    limb([side * 0.17, low + 0.14, 0], [side * 0.15, 0.55, 0.02], 0.1);
    limb([side * 0.15, 0.55, 0.02], [side * 0.13, 0.95, 0], 0.12);
    limb([side * 0.3, 1.42, 0], [side * 0.37, 1.12, 0.1], 0.095); // upper arm
    limb([side * 0.37, 1.12, 0.1], [side * 0.12, 1.14, 0.34], 0.08); // lower arm, to the camera
  }
  p.box(0.46, 0.2, 0.3, suit, [0, 0.96, 0]); // hips
  p.box(0.54, 0.54, 0.34, suit, [0, 1.3, 0]); // body
  p.box(0.5, 0.72, 0.24, m.white, [0, 1.4, -0.3]); // the pack that keeps him alive
  p.add(new THREE.SphereGeometry(0.2, 24, 18), suit, [0, 1.74, 0]);
  p.add(new THREE.SphereGeometry(0.175, 24, 18, 0, Math.PI), visor, [0, 1.75, 0.045]);
  p.box(0.2, 0.12, 0.1, m.dark, [0, 1.36, 0.22]); // the box of switches on the chest
  p.box(0.17, 0.17, 0.2, m.metal, [0, 1.15, 0.36]); // the camera
  p.cyl(0.055, 0.055, 0.12, m.dark, [0, 1.15, 0.51], [Math.PI / 2, 0, 0]);
  g.position.set(x, height(x, z), z);
  g.rotation.y = turn;
  scene.add(g);
  return g;
}

export const apollo11 = {
  id: "apollo11", gravity: 1.62, speed: 2.4, reach: 75, blocks: [[0, -9, 4.3]], pitch: 0, look: V(0, 1.6, -9),
  spots: [[0.2, -4.5, 3], [-6, -4, 3], [47, -14.5, 7], [7, -5, 3]],
  shots: [{ x: 1.5, z: 5, yaw: 0.04, pitch: 0.5, fov: 86 }],
  linger: { 2: 10 }, // at the crater: long enough for him to be seen, the click and a look at the picture
  // on the tour: beside him while he takes his picture; then back from the mirror, so that it and the Earth are both in sight
  tourShots: { 2: { x: 43, z: -12.5, yaw: -1.29, pitch: -0.1, fov: 74 }, 3: { x: 8.5, z: -1.1, yaw: 0.47, pitch: 0.6, fov: 112 } },
  height: heightOf({ seed: 3, rough: 0.35, bumps: 260, hills: 3, craters: [[60, -20, 15, 3.6]], radius: 1737400 }),
  text: {
    de: { title: "Apollo 11", landing: "Landung im Meer der Ruhe, wo am 20. Juli 1969 die ersten Menschen ankamen.", note: "Gelände und Geräte sind nachgebaut, nicht vermessen.", jumped: "Fast 3 m hoch: auf der Erde wären es mit demselben Sprung 46 cm.",
      spots: [["Mondlandefähre", "Eagle setzte mit Treibstoff für weniger als eine Minute auf. Das Unterteil steht noch dort, mit einer Tafel: Wir kamen in Frieden für die ganze Menschheit. Das Oberteil brachte Armstrong und Aldrin zurück zu Michael Collins, der oben allein kreiste."], ["Flagge", "Die beiden waren etwa zweieinhalb Stunden draußen und sammelten 21,5 kg Gestein. Beim Start blies das Triebwerk die Flagge um. Hier steht sie, wie sie aufgestellt wurde."], ["Little-West-Krater", "Armstrong ging etwa 60 m bis zu diesem Krater und fotografierte hinein."], ["Messgeräte", "Ein Erdbebenmesser und ein Laserspiegel. Ein Blitz von der Erde trifft ihn und ist nach 2,5 Sekunden zurück, hier sichtbar gemacht. So weiß man: der Mond entfernt sich jedes Jahr um 3,8 cm."]] },
    en: { title: "Apollo 11", landing: "Landing in the Sea of Tranquillity, where the first people arrived on 20 July 1969.", note: "Ground and hardware are rebuilt by hand, not surveyed.", jumped: "Almost 3 m high: the same push gives 46 cm on the Earth.",
      spots: [["Lunar module", "Eagle touched down with less than a minute of fuel left. The lower part is still there, with a plaque: We came in peace for all mankind. The upper part took Armstrong and Aldrin back to Michael Collins, circling alone above."], ["Flag", "The two were outside for about two and a half hours and collected 21.5 kg of rock. At lift-off the engine blast knocked the flag over. Here it stands as it was put up."], ["Little West crater", "Armstrong walked about 60 m to this crater and photographed into it."], ["Instruments", "A seismometer and a laser mirror. A flash from the Earth hits it and is back after 2.5 seconds, made visible here. So we know: the Moon moves 3.8 cm farther away every year."]] },
  },
  build(ctx) {
    // the landing was in the morning: a low Sun; the Earth stands high in the sky there
    const a = airless(ctx, { sun: V(0.8, 0.24, 0.45), light: 3.4 });
    const { scene, height } = ctx;
    lunarModule(scene, height, 0, -9);
    flag(scene, height, -6, -5.5);
    prints(scene, height, [[[0, -5.5], [-5, -5]], [[1, -6], [20, -11]], [[20, -11], [48, -17]], [[-1, -5], [-3, 3]]]);
    // the Earth high overhead, as it really stood there
    const up = V(-0.2, 0.9, -0.39).normalize(), earth = livingEarth(700 * Math.sin((0.95 * Math.PI) / 180), a.sun, ctx.phone);
    earth.position.copy(up).multiplyScalar(700);
    earth.rotation.set(0.3, 3.4, 0);
    scene.add(earth);
    tag(scene, ctx.lang === "de" ? "Die Erde" : "The Earth", up.clone().multiplyScalar(60).add(V(0, -4.5, 0)), 3.4);
    tag(scene, ctx.lang === "de" ? "Meer der Ruhe" : "Sea of Tranquillity", V(-14, 5.5, -26), 2.2);
    instruments(scene, height);
    const ranging = laser(scene, V(6, height(6, -6) + 0.36, -6), up, ctx.lang);
    // at the rim of Little West: he looks in and takes his picture (walk.js shows the finder, the click and the print)
    const man = [45.9, -13], pit = [60, -20], dx = pit[0] - man[0], dz = pit[1] - man[1];
    const armstrong = astronaut(scene, height, ...man, Math.atan2(dx, dz));
    a.done();
    return {
      update: (dt, now, rig) => ranging(now, rig && Math.hypot(rig.position.x - 7, rig.position.z + 5) < 11),
      photo: {
        mark: 2, x: man[0], z: man[1], eye: 1.4, fov: 62,
        yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(height(...pit) - height(...man) - 1.4, Math.hypot(dx, dz)) + 0.14,
        hide: (away) => (armstrong.visible = !away),
      },
    };
  },
};

// The crater at the south pole, to stand at: angles as they really are, the distances drawn ten times shorter
const PIT = { r: 1100, z: -1109, deep: 420 };
const inPit = (x, z) => PIT.r - Math.hypot(x, z - PIT.z); // metres inside the rim (negative: outside)
function rimHeight(x, z) {
  const inside = inPit(x, z), far = Math.hypot(x, z);
  let y = (noise(x / 9 + 3, z / 9) - 0.5) * 0.7 + (noise(x / 2.4, z / 2.4) - 0.5) * 0.16;
  if (inside > 0) {
    // a rounded lip, a wall of thirty degrees, a floor that flattens out
    const fall = inside < 6 ? (inside * inside) / 12 : inside - 3;
    y -= PIT.deep * (1 - Math.exp((-fall * 0.6) / PIT.deep)) * 1.25;
    y += (noise(x / 90, z / 90) - 0.5) * 34 * smooth(inside, 12, 120) + (noise(x / 23, z / 23) - 0.5) * 6 * smooth(inside, 8, 40);
  } else y += (noise(x / 140 + 9, z / 140) - 0.5) * 60 * smooth(far, 90, 500) - smooth(-inside, 60, 900) * 40;
  return Math.max(y, -PIT.deep);
}

export const shackleton = {
  id: "shackleton", gravity: 1.62, speed: 2.4, reach: 45, edge: -8.5, pitch: -0.12, look: V(0, -6, -40), exposure: 1.15,
  linger: { 0: 10 },
  spots: [[0, -6.5, 3], [13, -5, 3], [-12, -4, 3], [-6, 8, 3]],
  shots: [{ x: 0, z: -5, yaw: 0, pitch: -0.22 }, { x: 0, z: -3, yaw: 0, pitch: -0.18 }, { x: 5, z: 5, yaw: -0.82, pitch: 0.2 }, { x: -4, z: 0, yaw: 0.1, pitch: 0.03, fov: 46 }, { x: -3, z: 2, yaw: -1.1, pitch: 0.02 }],
  height: rimHeight,
  text: {
    de: { title: "Südpol: Krater Shackleton", landing: "Landung auf dem Rand. Vor dir geht es über 4 km hinab, die andere Seite ist 21 km weit weg.", note: "Die Winkel stimmen, die Entfernungen sind zehnfach verkürzt gezeichnet.", jumped: "Fast 3 m hoch, bei einem Sechstel der Erdschwere.",
      spots: [["Der Abgrund", "Dort unten scheint nie die Sonne. Es sind etwa −180 °C. Ob viel Wassereis liegt, ist noch nicht sicher."], ["Solarmast", "Auf Teilen des Randes scheint fast das ganze Jahr die Sonne. Masten wie dieser könnten hier Strom liefern."], ["Die Erde", "Vom Südpol aus steht die Erde ganz tief und schaukelt nur ein wenig am Horizont."], ["Lange Schatten", "Die Sonne kommt hier kaum über den Horizont. Jeder Stein wirft einen Schatten, viel länger als er selbst."]] },
    en: { title: "South pole: Shackleton crater", landing: "Landing on the rim. Ahead it drops more than 4 km, and the far side is 21 km away.", note: "The angles are right, the distances are drawn ten times shorter.", jumped: "Almost 3 m high, at a sixth of the Earth's gravity.",
      spots: [["The abyss", "The Sun never shines down there. It is about −180 °C. How much water ice lies there is not yet certain."], ["Solar mast", "Parts of the rim are sunlit for most of the year. Masts like this one could supply power here."], ["The Earth", "Seen from the south pole the Earth stands very low and only rocks a little on the horizon."], ["Long shadows", "The Sun barely clears the horizon here. Every stone casts a shadow far longer than itself."]] },
  },
  build(ctx) {
    const { renderer, scene, camera, phone, lang } = ctx;
    const height = ctx.height, word = lang === "de";
    camera.far = 9000;
    camera.updateProjectionMatrix();
    const sun = V(0.86, 0.13, -0.3).normalize();
    scene.add(stars(phone ? 2500 : 4500, 4000), sunDisc(V(0.86, 0.05, -0.3).normalize(), 0.53, 3800), new THREE.HemisphereLight(0x8090b0, 0x302a24, 0.16));
    sunLight(scene, sun, 0xfff0dc, 5.2, phone, 34);
    // the light ends at the lip: further down only the glow of the lit walls, then nothing
    const tint = (x, z, y) => {
      const k = 1 - smooth(-y, 30, 260) * 0.965;
      return [k, k * (1 + (1 - k) * 0.05), k * (1 + (1 - k) * 0.16)];
    };
    const maps = surfaceMaps({ ...DUST, base: [156, 152, 146], pits: 260, seed: 33 }, 1500, phone ? 512 : 1024);
    scene.add(ground(height, maps, tint, phone, 2600));
    const rock = surfaceMaps({ ...DUST, stones: 250, pits: 60 }, 1, 512);
    scene.add(stones(height, { count: phone ? 600 : 1300, fine: !phone, near: 1.4, far: 32, small: 0.02, big: 0.16, color: 0x8b8780, sharp: true, maps: rock, seed: 4 }));
    scene.add(stones(height, { count: phone ? 120 : 240, near: 7, far: 60, small: 0.12, big: 0.9, color: 0x8b8780, sharp: true, maps: rock, seed: 9 }));
    // frost on the floor of the night, glittering faintly in the starlight
    const random = rand(44), spots = [];
    for (let i = 0; i < (phone ? 700 : 1600); i++) {
      const a = random() * 6.2832, d = Math.sqrt(random()) * 420, x = Math.cos(a) * d, z = PIT.z + Math.sin(a) * d;
      spots.push(x, height(x, z) + 1.5, z);
    }
    const frost = new THREE.BufferGeometry();
    frost.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
    const ice = new THREE.Points(frost, new THREE.PointsMaterial({ color: 0x8fd0ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.5, depthWrite: false }));
    ice.frustumCulled = false;
    scene.add(ice);
    const earth = livingEarth(3000 * Math.sin((0.95 * Math.PI) / 180), V(sun.x, 0.1, sun.z), phone);
    earth.position.set(-0.12, 0.045, -0.99).normalize().multiplyScalar(3000);
    scene.add(earth);
    // the power plant on the rim: a tall lattice mast with its wall of solar cells, a cable to the battery station
    const g = new THREE.Group(), m = materials(), p = parts(g);
    const glassy = m.panel.clone();
    glassy.emissive = new THREE.Color(0x14306a);
    glassy.emissiveIntensity = 0.7;
    const bright = new THREE.MeshStandardMaterial({ color: 0xd8dce4, roughness: 0.4, metalness: 0.7, emissive: 0x3a404c });
    const leg = (k, y) => [Math.cos(k * 2.0944) * (0.62 - y * 0.05), y, Math.sin(k * 2.0944) * (0.62 - y * 0.05)];
    for (let k = 0; k < 3; k++) {
      p.rod(leg(k, 0), leg(k, 9.4), 0.04, bright);
      for (let y = 0; y < 9; y += 1.05) p.rod(leg(k, y), leg(k + 1, y + 1.05), 0.016, bright), p.rod(leg(k, y + 1.05), leg(k + 1, y + 1.05), 0.016, bright);
      p.cyl(0.18, 0.22, 0.08, m.foil, [leg(k, 0)[0], 0.04, leg(k, 0)[2]]);
    }
    for (let row = 0; row < 7; row++) for (const col of [-1, 0, 1]) p.box(0.04, 0.6, 0.74, glassy, [0.12, 4.3 + row * 0.66, col * 0.79]);
    for (const col of [-1.19, -0.395, 0.395, 1.19]) p.box(0.09, 4.75, 0.06, bright, [0.1, 6.28, col]);
    for (const y of [3.92, 8.63]) p.box(0.1, 0.07, 2.44, bright, [0.1, y, 0]);
    p.cyl(0.05, 0.05, 1.1, bright, [0, 9.95, 0]);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd060 }));
    beacon.position.y = 10.55;
    g.add(beacon);
    g.position.set(17, height(17, -5.5), -5.5);
    g.rotation.y = 0.25;
    g.traverse((o) => (o.castShadow = true));
    scene.add(g);
    // the battery station and the cable lying on the ground between the two
    const station = new THREE.Group(), q = parts(station);
    q.box(1.5, 0.8, 1, m.foil, [0, 0.55, 0]);
    q.box(1.6, 0.07, 1.1, m.white, [0, 0.99, 0]);
    for (let i = 0; i < 6; i++) q.box(0.16, 0.5, 0.03, m.dark, [-0.55 + i * 0.22, 0.55, 0.52]);
    for (const [dx, dz] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) q.cyl(0.05, 0.09, 0.3, m.metal, [dx, 0.1, dz]);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0x66ff8c }));
    lamp.position.set(0.6, 0.85, 0.52);
    station.add(lamp);
    station.position.set(11, height(11, -7), -7);
    station.rotation.y = -0.6;
    scene.add(station);
    const run = new THREE.CatmullRomCurve3([[17, -5.5], [15.4, -7.2], [13.4, -6], [11.6, -7]].map(([x, z]) => V(x, height(x, z) + 0.05, z)));
    const points = run.getPoints(60).map((v) => v.setY(height(v.x, v.z) + 0.05));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 160, 0.045, 8), new THREE.MeshStandardMaterial({ color: 0xc8a040, roughness: 0.5, metalness: 0.3, emissive: 0x241800 }));
    cable.castShadow = true;
    scene.add(cable);
    tag(scene, word ? "Batterien: Strom für die Nacht" : "Batteries: power for the night", V(11, height(11, -7) + 2, -7), 0.5);
    tag(scene, word ? "Ewige Nacht: Wassereis vermutet" : "Endless night: water ice suspected", V(0, -40, -260), 16);
    tag(scene, word ? "Andere Seite: 21 km" : "Far side: 21 km", V(330, 70, -2200), 70);
    // the power plant does not stand there yet: it appears only while one speaks of it, then fades away
    const planned = [g, station, cable, scene.children[scene.children.length - 3]], skins = new Set();
    for (const thing of planned) thing.traverse((o) => o.material && skins.add(o.material));
    for (const skin of skins) skin.userData.full ??= skin.opacity, (skin.transparent = true);
    let there = 0;
    const appear = (k) => {
      for (const thing of planned) thing.visible = k > 0.01;
      for (const skin of skins) skin.opacity = skin.userData.full * k;
    };
    appear(0);
    mirror(renderer, scene, 0x05070d, 0x55504a, sun);
    return {
      bloom: [0.55, 0.5, 0.85],
      update: (dt, now) => (ice.material.opacity = 0.35 + 0.2 * Math.sin(now * 1.7)),
      telling(dt, i) {
        there = Math.max(0, Math.min(1, there + (i === 1 ? dt : -dt) * 0.9));
        appear(there);
      },
    };
  },
};

export const farside = {
  id: "farside", gravity: 1.62, speed: 2.4, reach: 45, blocks: [[2, -10, 2.8], [-6, -7, 1.6]], pitch: -0.03, look: V(0, 1.2, -9),
  spots: [[2, -5.5, 3], [-5, -4.5, 3], [8, -3, 3]],
  height: heightOf({ seed: 21, rough: 0.5, bumps: 420, hills: 9, radius: 1737400, craters: [[-14, -24, 9, 2], [26, 6, 7, 1.4]] }),
  text: {
    de: { title: "Rückseite des Mondes", landing: "Landung im Von-Kármán-Krater, wo am 3. Januar 2019 die erste Sonde auf der Rückseite aufsetzte.", note: "Von hier sieht man die Erde nie. Die Geräte sind vereinfacht nachgebaut.", jumped: "Fast 3 m hoch, bei einem Sechstel der Erdschwere.",
      spots: [["Lander Chang'e 4", "Vier Beine, Kameras und ein Empfänger, der in die Stille des Alls hinaushorcht."], ["Rover Yutu-2", "Der kleine Wagen misst mit Radar, wie der Boden unter der Oberfläche geschichtet ist."], ["Funkstille", "Der Mond schirmt alle Funkwellen der Erde ab. Daten gehen nur über einen Relaissatelliten."]] },
    en: { title: "Far side of the Moon", landing: "Landing in Von Kármán crater, where the first probe touched down on the far side on 3 January 2019.", note: "The Earth is never seen from here. The hardware is a simplified copy.", jumped: "Almost 3 m high, at a sixth of the Earth's gravity.",
      spots: [["Chang'e 4 lander", "Four legs, cameras and a receiver that listens out into the quiet of space."], ["Yutu-2 rover", "The little car uses radar to see the layers under the surface."], ["Radio silence", "The Moon blocks all radio from the Earth. Data goes home through a relay satellite."]] },
  },
  build(ctx) {
    const a = airless(ctx, { sun: V(-0.6, 0.45, 0.65), light: 3.1, maps: { ...DUST, base: [112, 108, 102], pits: 340, seed: 31 }, rocks: 0x77716a });
    const { scene, height, lang } = ctx;
    lander(scene, height, 2, -10);
    const car = rover(scene, height, -6, -7), word = lang === "de";
    // Yutu-2 can be driven: the eye follows behind it
    let h = car.g.rotation.y, driven = -9, clock = 0;
    const dust = wheelDust(scene, ctx.phone ? 260 : 520);
    // one step of the drive: the rover follows the ground, its wheels turn and throw up dust
    const roll_on = (go) => {
      const pos = car.g.position;
      pos.x -= Math.sin(h) * go;
      pos.z -= Math.cos(h) * go;
      const d = Math.hypot(pos.x, pos.z);
      if (d > 40) (pos.x *= 40 / d), (pos.z *= 40 / d);
      pos.y = height(pos.x, pos.z) - 0.03;
      const fx = -Math.sin(h) * 0.6, fz = -Math.cos(h) * 0.6;
      const pitch = Math.atan2(height(pos.x + fx, pos.z + fz) - height(pos.x - fx, pos.z - fz), 1.2);
      const roll = Math.atan2(height(pos.x - fz, pos.z + fx) - height(pos.x + fz, pos.z - fx), 1.2);
      car.g.rotation.set(pitch, h, roll, "YXZ");
      car.wheels.forEach((w) => (w.rotation.x -= go / 0.19));
      if (Math.abs(go) > 1e-4) dust.throw_(car.g, Math.sign(go), height);
    };
    const driver = {
      name: word ? "Rover fahren" : "Drive the rover",
      hint: word ? "Kreis: vor und zurück, links und rechts lenken. Wischen: umschauen. (Echt fährt Yutu-2 nur ein paar Meter am Tag.)" : "Circle: forward and back, steer left and right. Swipe: look round. (Really Yutu-2 does only a few metres a day.)",
      drive(dt, ahead, side) {
        h -= side * dt * 1.3 * (ahead < -0.1 ? -1 : 1);
        if (Math.abs(ahead) > 0.05 || Math.abs(side) > 0.05) driven = clock;
        roll_on(ahead * 2.5 * dt);
      },
      eye(rig, cam, yaw, pitch) {
        const pos = car.g.position, a = h + yaw, far = 4.5;
        rig.position.copy(pos);
        cam.position.set(Math.sin(a) * far, Math.max(0.6, 2.2 - pitch * far * 0.8), Math.cos(a) * far);
        const floor = height(pos.x + cam.position.x, pos.z + cam.position.z) + 0.5 - pos.y;
        if (cam.position.y < floor) cam.position.y = floor;
        cam.lookAt(pos.x, pos.y + 0.7, pos.z);
      },
    };
    prints(scene, height, [[[-6, -7.5], [-14, -13]], [[-14, -13], [-22, -26]]]);
    // the relay satellite that carries the words home (far too small to be seen really, so it is marked)
    const relay = satellite(2.2);
    relay.position.set(-16, 24, -52);
    relay.rotation.set(0.4, 0.6, 0.2);
    scene.add(relay);
    tag(scene, lang === "de" ? "Relaissatellit Queqiao" : "Relay satellite Queqiao", V(-16, 20, -52), 3.6);
    tag(scene, lang === "de" ? "Von-Kármán-Krater" : "Von Kármán crater", V(12, 5, -28), 2.2);
    a.done();
    // while nobody steers it, it works its way a little forwards and back by itself
    return {
      vehicles: [driver],
      update(dt, now) {
        clock = now;
        if (now - driven > 6) roll_on(Math.sin(now * 0.45) * 0.55 * dt);
        dust.step(dt);
      },
    };
  },
};

export const eclipse = {
  id: "eclipse", watch: true, brisk: true, period: 48, exposure: 1.05,
  height: heightOf({ seed: 17, rough: 0.7, bumps: 200, hills: 14, radius: 1737400 }),
  text: {
    de: { title: "Die Erde verdeckt die Sonne", story: [[0, "Vom Mond aus gesehen", "Die Erde steht am Himmel, fast viermal so breit wie die Sonne."], [11, "Die Sonne verschwindet", "Die Erde schiebt sich davor. Auf der Erde sieht man jetzt eine Mondfinsternis."], [24, "Ein roter Ring", "Die Lufthülle der Erde biegt rotes Licht um sie herum: alle Sonnenauf- und -untergänge zugleich."], [38, "Und wieder Licht", "Die Sonne kommt auf der anderen Seite hervor. In echt dauert das Stunden."]] },
    en: { title: "The Earth covers the Sun", story: [[0, "Seen from the Moon", "The Earth hangs in the sky, almost four times as wide as the Sun."], [11, "The Sun disappears", "The Earth moves in front. On the Earth people now see a lunar eclipse."], [24, "A red ring", "The Earth's air bends red light around it: all its sunrises and sunsets at once."], [38, "Light again", "The Sun comes out on the other side. In reality this takes hours."]] },
  },
  build(ctx) {
    const { renderer, scene, camera, phone, height } = ctx;
    const dir = V(0, 0.19, -1).normalize(), sunAt = dir.clone(), toSun = dir.clone();
    scene.add(stars(phone ? 2200 : 4000));
    const fill = new THREE.HemisphereLight(0x8a93a8, 0x4a4640, 0.3);
    scene.add(fill);
    const light = sunLight(scene, V(0.5, 0.35, 0.5).normalize(), 0xfff3e2, 2.6, phone);
    scene.add(ground(height, surfaceMaps(DUST, 280, phone ? 512 : 1024), null, phone));
    const rock = surfaceMaps({ ...DUST, stones: 250, pits: 60 }, 1, 512);
    scene.add(stones(height, { count: phone ? 700 : 1400, near: 1.5, far: 40, small: 0.03, big: 0.3, color: 0x8b8780, sharp: true, maps: rock, seed: 5 }));
    scene.add(stones(height, { color: 0x8b8780, sharp: true, maps: rock, count: phone ? 700 : 1500, near: 40, far: 210, spread: 0.9, small: 0.35, big: 2.8, seed: 15 })); // and on into the distance
    // the sizes are true (Sun 0.53°, Earth 1.9°); the eye looks through a narrow lens, so that both are large enough to see
    const sun = sunDisc(sunAt, 0.53, 900);
    sun.children[0].material.color.setRGB(2.6, 2.5, 2.3); // brighter, and the glow of so small a disc turns square
    // round the glaring disc its crown: hundreds of fine streamers, slowly turning against each other
    const crowns = [corona(91, 62), corona(17, 104)];
    crowns[1].material.opacity = 0.55;
    sun.add(...crowns);
    const earth = livingEarth(880 * Math.tan((0.95 * Math.PI) / 180), toSun, phone);
    earth.position.copy(dir).multiplyScalar(880);
    earth.rotation.set(0.3, 3.3, 0);
    const shade = earth.userData.uniforms.uShade;
    const r = 900 * Math.tan((0.95 * Math.PI) / 180);
    const ring = glow(r * 2.9, [[0, "rgba(255,60,20,0)"], [0.66, "rgba(255,60,20,0)"], [0.7, "rgba(255,120,60,1)"], [0.77, "rgba(220,50,20,0.55)"], [1, "rgba(120,20,10,0)"]]);
    ring.position.copy(dir).multiplyScalar(870);
    const air = glow(r * 2.9, [[0, "rgba(80,150,255,0)"], [0.66, "rgba(80,150,255,0)"], [0.695, "rgba(120,180,255,0.55)"], [0.76, "rgba(60,120,255,0.12)"], [1, "rgba(0,0,0,0)"]]);
    air.position.copy(ring.position);
    scene.add(sun, earth, air, ring);
    return {
      bloom: [0.75, 0.35, 0.55],
      watch(now, cam) {
        const t = now % 48;
        const off = t < 24 ? (1 - smooth(t, 4, 24)) * 1 : -smooth(t, 36, 47); // where the Sun stands beside the Earth: 1 → behind → -1
        sunAt.copy(dir).add(V(off * 0.05, 0, 0)).normalize();
        sun.position.copy(sunAt).multiplyScalar(900);
        sun.children[0].lookAt(0, 0, 0);
        const covered = 1 - smooth(Math.abs(off) * 0.05 * (180 / Math.PI), 0.65, 1.25);
        sun.visible = covered < 0.995;
        crowns[0].material.rotation = now * 0.015;
        crowns[1].material.rotation = -now * 0.009;
        ring.material.opacity = smooth(covered, 0.5, 1);
        air.material.opacity = 1 - covered;
        toSun.copy(sunAt);
        shade.value = 1 - covered * 0.25; // the lights of the cities stay
        earth.rotation.y = 3.3 + now * 0.004;
        light.intensity = 2.6 * (1 - covered);
        light.color.setRGB(1, 0.95 - 0.5 * covered, 0.88 - 0.6 * covered);
        fill.color.set(0x8a93a8).lerp(new THREE.Color(0x8a2a14), covered);
        fill.intensity = 0.3 + covered * 0.25;
        cam.position.set(0, height(0, 0) + 1.6, 0);
        cam.fov = 17;
        cam.updateProjectionMatrix();
        cam.rotation.set(0.135, 0, 0);
      },
    };
  },
};
