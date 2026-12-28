// The start of a Saturn V, 16 July 1969: seen from close by, from the place of the press 5.5 km away, and from the tower.
// 1 unit = 1 m. The moments keep the true times: about nine seconds of fire before the rocket is let go, sound at 340 m/s.
import * as THREE from "three";
import { V, rand, noise, materials, parts, airSky, sunLight, mirror } from "./kit.js";
import { light } from "./space.js";
import { billows, water, sounds, letters, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { flame } from "./flame.js";
import { person } from "./people.js";
import { grass } from "./green.js";

// white skin with the seams of its plates, so that a big smooth tube still has a surface
function skin(black) {
  const c = document.createElement("canvas");
  c.width = 1024, c.height = 1024;
  const g = c.getContext("2d"), random = rand(41);
  g.fillStyle = "#e9e8e4";
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${random() < 0.5 ? "90,86,80" : "255,255,255"},${random() * 0.05})`;
    g.fillRect(random() * 1024, random() * 1024, 4 + random() * 26, 60 + random() * 300);
  }
  for (const [x, y, w, h] of black) (g.fillStyle = "#141416"), g.fillRect(x * 1024, y * 1024, w * 1024, h * 1024);
  // ribs run down the belts between the tanks; frost and streaks of water lie on the cold ones
  for (const y of [0.33, 0.5, 0.78]) for (let x = 0; x < 1024; x += 3.2) (g.fillStyle = "rgba(40,40,46,0.16)"), g.fillRect(x, y * 1024, 1.3, 92);
  for (let i = 0; i < 420; i++) { const x = random() * 1024, y = random() * 1024, l = 30 + random() * 160, d = g.createLinearGradient(0, y, 0, y + l), k = random() < 0.6 ? "255,255,255" : "96,92,84"; d.addColorStop(0, `rgba(${k},${random() * 0.22})`), d.addColorStop(1, `rgba(${k},0)`), (g.fillStyle = d), g.fillRect(x, y, 1 + random() * 3, l); }
  g.strokeStyle = "rgba(60,60,60,0.28)";
  for (let y = 0; y < 1024; y += 64) g.beginPath(), g.moveTo(0, y), g.lineTo(1024, y), g.stroke();
  for (let x = 0; x < 1024; x += 1024 / 72) (g.strokeStyle = "rgba(60,60,60,0.12)"), g.beginPath(), g.moveTo(x, 0), g.lineTo(x, 1024), g.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

// the rocket, 110.6 m from the engines to the tip of the escape tower; 0 is the end of the engine bells
export function saturnV() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  const paint = (black = []) => new THREE.MeshStandardMaterial({ map: skin(black), roughness: 0.42, metalness: 0.05 });
  const white = paint(), dark = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.6 });
  const quarter = (y, h) => [[0, y, 0.25, h], [0.5, y, 0.25, h]];
  // first stage: 42 m long, 10.1 m wide, black and white in quarters below and between the tanks
  const first = p.cyl(5.05, 5.05, 38, paint([...quarter(0.8, 0.2), ...quarter(0.36, 0.13), ...quarter(0, 0.1)]), [0, 25.5, 0], undefined, 72);
  p.cyl(5.05, 5.4, 3, dark, [0, 5, 0], undefined, 48);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4, x = Math.cos(a), z = Math.sin(a);
    // the fairings over the outer engines and the fins
    p.cyl(1.1, 2.5, 8, i % 2 ? white : dark, [x * 4.6, 6.6, z * 4.6], undefined, 32);
    const fin = p.add(new THREE.BufferGeometry(), m.white);
    fin.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.12, 3.4, 0, 0.05, 2.1, 4.4, 0.04, 0, 6, 0.1, 0, 0, -0.12, 3.4, 0, -0.05, 2.1, 4.4, -0.04, 0, 6, -0.1], 3));
    fin.geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3]);
    fin.geometry.computeVertexNormals();
    fin.position.set(x * 6.4, 3, z * 6.4);
    fin.rotation.y = -a;
  }
  // five engines
  const bell = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => { const u = i / 15; return new THREE.Vector2(0.55 + 1.3 * Math.sqrt(u), 5.6 * (1 - u)); }), 36);
  const metal = new THREE.MeshStandardMaterial({ color: 0x5a5046, roughness: 0.45, metalness: 0.9, side: THREE.DoubleSide });
  for (const [x, z] of [[0, 0], [3.4, 3.4], [-3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]]) p.add(bell, metal, [x, -0.6, z]);
  // second stage, third stage, the ring of the computers
  p.cyl(5.05, 5.05, 5.5, paint(quarter(0, 1)), [0, 47.2, 0], undefined, 72);
  p.cyl(5.05, 5.05, 19.4, paint([[0, 0.86, 1, 0.05]]), [0, 59.6, 0], undefined, 72);
  p.cyl(3.3, 5.05, 5.8, white, [0, 72.2, 0], undefined, 72);
  p.cyl(3.3, 3.3, 14, paint([...quarter(0.8, 0.2), [0, 0, 1, 0.05]]), [0, 82, 0], undefined, 60);
  // the Lunar Module under its cover, the service module, the capsule, the escape tower
  p.cyl(1.95, 3.3, 8.5, white, [0, 93.2, 0], undefined, 60);
  p.cyl(1.95, 1.95, 7.4, new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.3, metalness: 0.75 }), [0, 101.1, 0], undefined, 48);
  p.cyl(0.42, 1.95, 3.4, m.white, [0, 106.5, 0], undefined, 48);
  for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78, b = a + Math.PI / 2, y = 108 + k * 0.62;
    p.rod([Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], [Math.cos(b) * 0.5, y + 0.62, Math.sin(b) * 0.5], 0.05, m.white);
    p.rod([Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], [Math.cos(a) * 0.5, y + 0.62, Math.sin(a) * 0.5], 0.06, m.white);
  }
  p.cyl(0.33, 0.33, 4.6, m.white, [0, 113.4, 0], undefined, 20);
  p.cyl(0.02, 0.33, 0.9, dark, [0, 116.1, 0], undefined, 20);
  // USA down the first stage, UNITED STATES down the second
  for (const turn of [0.4, 0.4 + Math.PI]) {
    const put = (text, y, tall, wide, r) => {
      const arc = wide / r, sheet = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 16, 1, true, turn - arc / 2, arc), new THREE.MeshStandardMaterial({ map: letters(text, { colour: "#b41c1c", font: "700 230px Arial", w: 256 * text.length, h: 256, down: true }), transparent: true, roughness: 0.5 }));
      sheet.position.y = y;
      g.add(sheet);
    };
    put("USA", 30, 13, 3.6, 5.09);
    put("UNITED", 62, 12, 1.9, 5.09);
  }
  g.userData.first = first;
  return g;
}

// the red tower with its swing arms, on the grey launch platform; the rocket stands at 0
function tower(scene) {
  const g = new THREE.Group(), m = materials(), p = parts(g), red = new THREE.MeshStandardMaterial({ color: 0xa22a18, roughness: 0.65, metalness: 0.3 }), grey = new THREE.MeshStandardMaterial({ color: 0x7c7f84, roughness: 0.8 });
  const X = -19, half = 6;
  // the platform with the hole for the fire
  const deck = new THREE.MeshStandardMaterial({ map: plates("#74777b", 14, 5), roughness: 0.75, metalness: 0.35 });
  for (const [w, d, x, z] of [[41, 12, -8, 14], [41, 12, -8, -14], [16, 16, -20.5, 0], [5, 16, 10, 0]]) p.add(new THREE.BoxGeometry(w, 7.6, d), deck, [x, 6.6, z]);
  // rails round the platform, boxes and pipes on it
  const rail = (a, b) => { for (const h of [0.55, 1.1]) p.rod([a[0], 10.4 + h, a[1]], [b[0], 10.4 + h, b[1]], 0.045, m.white); const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5); for (let i = 0; i <= n; i++) { const u = i / n; p.rod([a[0] + (b[0] - a[0]) * u, 10.3, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * u, 11.5, a[1] + (b[1] - a[1]) * u], 0.05, m.white); } };
  rail([-28.2, 19.8], [12.2, 19.8]), rail([-28.2, -19.8], [12.2, -19.8]), rail([12.2, -19.8], [12.2, 19.8]);
  for (const [x, z, w, h, d] of [[-7, 13, 3, 1.6, 2], [3, 15.5, 2, 1.1, 1.4], [9.6, 12.6, 1.6, 2.1, 1.6], [-11, -14, 3.4, 1.7, 2], [8.5, -13, 2, 1.3, 2]]) p.box(w, h, d, grey, [x, 10.4 + h / 2, z]);
  for (const z of [9.4, 10, -9.4]) p.cyl(0.16, 0.16, 30, m.white, [-7, 10.62, z], [0, 0, Math.PI / 2], 14);
  // the four hold-down arms that keep the rocket until the thrust is up, and the masts that feed its foot
  const yellow = new THREE.MeshStandardMaterial({ color: 0x8c8f92, roughness: 0.55, metalness: 0.5 }), holds = [0, 1, 2, 3].map((i) => {
    const h = new THREE.Group(), q = parts(h);
    q.box(1.5, 0.7, 1.7, yellow, [1.0, 0.35, 0]);
    for (const s of [-0.62, 0.62]) q.box(0.3, 3.5, 0.24, yellow, [0.75, 1.9, s], [0, 0, 0.2]), q.box(0.24, 2.9, 0.2, yellow, [1.35, 1.6, s], [0, 0, 0.62]);
    const claw = new THREE.Group(), c = parts(claw);
    c.box(1.7, 0.55, 1.1, red, [-0.6, 0.1, 0]), c.box(0.5, 1.0, 1.3, yellow, [0.2, 0, 0]);
    claw.position.set(0.55, 3.6, 0), h.add(claw), h.userData.claw = claw;
    h.position.set(Math.cos(i * Math.PI / 2) * 7.0, 10.4, Math.sin(i * Math.PI / 2) * (i % 2 ? 8.4 : 7)), h.rotation.y = -i * Math.PI / 2;
    g.add(h);
    return h;
  }), masts = [[-9.5, 9.5, -0.785], [9.4, 9.4, -2.356], [9.4, -9.4, 2.356]].map(([x, z, turn]) => {
    const h = new THREE.Group(), q = parts(h);
    q.box(0.9, 6.4, 1.3, m.white, [0, 3.2, 0]), q.box(1.5, 0.9, 1.6, red, [0.3, 6.3, 0]);
    for (const s of [-0.3, 0, 0.3]) q.cyl(0.09, 0.09, 6, grey, [0.52, 3.1, s], undefined, 10);
    h.position.set(x, 10.4, z), h.rotation.order = "YXZ", h.rotation.y = turn - Math.PI / 2 + 1.5708, g.add(h);
    return h;
  });
  for (const x of [-26, -8, 8]) for (const z of [-17, 17]) p.box(3, 5, 3, grey, [x, 1.5, z]);
  const beams = [];
  const beam = (a, b, r) => beams.push([V(...a), V(...b), r]);
  const floors = 18, step = 6.2;
  for (let k = 0; k <= floors; k++) {
    const y = 10.4 + k * step;
    for (const s of [-1, 1]) {
      beam([X - half, y, s * half], [X + half, y, s * half], 0.28);
      beam([X + s * half, y, -half], [X + s * half, y, half], 0.28);
      if (k === floors) continue;
      beam([X - half, y, s * half], [X, y + step, s * half], 0.2), beam([X + half, y, s * half], [X, y + step, s * half], 0.2);
      beam([X + s * half, y, -half], [X + s * half, y + step, 0], 0.2), beam([X + s * half, y, half], [X + s * half, y + step, 0], 0.2);
      for (const q of [-1, 1]) beam([X + s * half, y, q * half], [X + s * half, y + step, q * half], 0.42);
    }
    p.box(half * 1.7, 0.2, half * 1.7, grey, [X, y, 0]);
  }
  // two lift shafts, pipes and cables beside them, lamps on every floor
  const shaft = new THREE.MeshStandardMaterial({ map: plates("#8a3426", 6, 26), roughness: 0.7, metalness: 0.3 }), lampy = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 1.2 });
  for (const s of [-1, 1]) p.box(2.6, floors * step, 2.3, shaft, [X - 1.6, 10.4 + (floors * step) / 2, s * 1.7]);
  for (let i = 0; i < 9; i++) p.cyl(0.09 + (i % 3) * 0.07, 0.09 + (i % 3) * 0.07, floors * step, i % 3 ? grey : m.white, [X + 2.1 + (i % 3) * 0.75, 10.4 + (floors * step) / 2, -3.4 + Math.floor(i / 3) * 0.7], undefined, 10);
  for (let k = 1; k <= floors; k++) for (const s of [-1, 1]) p.box(0.35, 0.18, 0.35, lampy, [X + half - 0.4, 10 + k * step, s * (half - 0.5)]);
  for (let k = 0; k <= floors; k++) for (const s of [-1, 1]) for (const h of [0.6, 1.15]) beam([X - half, 10.5 + k * step + h, s * half], [X + half, 10.5 + k * step + h, s * half], 0.045), beam([X + s * half, 10.5 + k * step + h, -half], [X + s * half, 10.5 + k * step + h, half], 0.045);
  // the crane on top
  const top = 10.4 + floors * step;
  p.box(5, 4, 5, red, [X, top + 2, 0]);
  beam([X - 9, top + 5, 0], [X + 24, top + 5, 0], 0.5), beam([X, top + 11, 0], [X + 24, top + 5, 0], 0.18), beam([X, top + 11, 0], [X - 9, top + 5, 0], 0.18), beam([X, top, 0], [X, top + 11, 0], 0.4);
  const rod = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), red, beams.length), seat = new THREE.Object3D();
  beams.forEach(([a, b, r], i) => {
    seat.position.copy(a).lerp(b, 0.5);
    seat.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    seat.scale.set(r * 2, a.distanceTo(b), r * 2);
    seat.updateMatrix();
    rod.setMatrixAt(i, seat.matrix);
  });
  rod.castShadow = true;
  g.add(rod);
  // the arms: they turn away as the rocket lifts
  const arms = [24, 47, 55, 68, 74, 86, 94, 103].map((y, i) => {
    const arm = new THREE.Group(), q = parts(arm), long = 12.6 - (y > 74 ? 5.05 - 3.3 - 1.7 : 0) - 5.2 + (y > 74 ? 1.7 : 0);
    for (const s of [-0.8, 0.8]) for (const h of [0, 1.7]) q.box(long, 0.24, 0.24, red, [long / 2, h, s]);
    for (let k = 0; k <= 5; k++) for (const s of [-0.8, 0.8]) q.box(0.16, 1.7, 0.16, red, [(long * k) / 5, 0.85, s]);
    q.box(long, 0.1, 1.5, grey, [long / 2, 0, 0]);
    q.box(1.2, 2.2, 2.2, m.white, [long - 0.3, 0.8, 0]);
    arm.position.set(X + half, y + 10.4 - 6, 3.4 - (i % 2) * 6.8);
    g.add(arm);
    return arm;
  });
  scene.add(g);
  return { arms, holds, masts };
}

// painted sheets of metal with seams, rivets, rust and stains
function plates(base, across, up) {
  const c = document.createElement("canvas"), random = rand(across * 7 + up);
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = base, g.fillRect(0, 0, 1024, 1024);
  const w = 1024 / across, h = 1024 / up;
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    (g.fillStyle = `rgba(${random() < 0.5 ? "0,0,0" : "255,255,255"},${random() * 0.1})`), g.fillRect(i * w, j * h, w, h);
    g.strokeStyle = "rgba(0,0,0,0.4)", g.lineWidth = 1.5, g.strokeRect(i * w, j * h, w, h);
    g.fillStyle = "rgba(0,0,0,0.3)";
    for (let k = 4; k < w; k += 9) g.fillRect(i * w + k, j * h + 4, 1.6, 1.6);
  }
  for (let i = 0; i < 260; i++) { const x = random() * 1024, y = random() * 1024, l = 20 + random() * 170, d = g.createLinearGradient(0, y, 0, y + l), a = random() * 0.28; d.addColorStop(0, `rgba(${random() < 0.5 ? "70,36,18" : "24,22,20"},${a})`), d.addColorStop(1, "rgba(30,20,14,0)"), (g.fillStyle = d), g.fillRect(x, y, 1.5 + random() * 5, l); }
  const map = new THREE.CanvasTexture(c);
  return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 8), map;
}

const FIRE = 12, GO = 20.9, THUNDER = 28;
export const saturnfive = {
  id: "saturnfive", watch: true, brisk: 2.2, runsOn: true, period: 57, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 12.4, len: 3 }, { t: 17, len: 9 }, { t: 38, len: 12 }],
  text: {
    de: { title: "Der Start der Saturn V", story: [[0, "Florida, Juli 1969", "Eine Million Menschen wartet am Strand. Drei sitzen oben auf der Rakete. Heute geht es zum Mond."], [11, "Zuerst kommt das Feuer", "Fünf Triebwerke zünden. Wir stehen über fünf Kilometer entfernt. Wir sehen alles und hören nichts."], [22, "Dann der Donner", "16 Sekunden braucht der Schall bis hierher. Jetzt bebt der Boden, und die Fenster klirren."], [36, "Über den Turm hinaus", "3.000 Tonnen heben ab. Jede Sekunde verbrennen 13 Tonnen Treibstoff."], [46, "Und dann wird es still", "Nach zwölf Minuten sind sie im All. Vier Tage später betritt zum ersten Mal ein Mensch den Mond."]] },
    en: { title: "The launch of the Saturn V", story: [[0, "Florida, July 1969", "A million people are waiting on the beaches. Three sit on top of the rocket. Today it goes to the Moon."], [11, "First comes the fire", "Five engines ignite. We stand more than five kilometres away. We see everything and hear nothing."], [22, "Then the thunder", "Sound takes 16 seconds to get here. Now the ground shakes and the windows rattle."], [36, "Clear of the tower", "3,000 tonnes lift off. Every second 13 tonnes of fuel burn."], [46, "And then it grows quiet", "After twelve minutes they are in space. Four days later a human being steps onto the Moon for the first time."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx;
    const sun = V(0.78, 0.3, 0.42).normalize(), noiseOf = sounds(quiet), random = rand(7);
    const heaven = airSky({ low: 0x8fa9c4, mid: 0x6f98c6, top: 0x2c5c9e, halo: 0xffe0b0, sun, tight: 24, disc: 0.004, clouds: 0.4 });
    scene.add(heaven);
    scene.fog = new THREE.FogExp2(0x9cb2c8, 0.00012);
    const fill = new THREE.HemisphereLight(0xc4d8f4, 0x8a7a5c, 1.1);
    scene.add(fill);
    const key = sunLight(scene, sun, 0xffe6c0, 3, phone, 90);
    if (key?.shadow) key.shadow.camera.far = 420, key.position.copy(sun).multiplyScalar(220), key.shadow.camera.updateProjectionMatrix();
    mirror(renderer, scene, 0x88a8d0, 0x8a8468, sun);
    // the pad: a concrete hill with the trench for the fire, then sand, scrub and the lagoon in front of the press
    const m = materials(), p = parts(scene), concrete = new THREE.MeshStandardMaterial({ color: 0xa09c92, roughness: 0.95 });
    const land = new THREE.PlaneGeometry(5200, 5200, phone ? 160 : 260, phone ? 160 : 260).rotateX(-Math.PI / 2), at = land.attributes.position, tint = new Float32Array(at.count * 3);
    // water from 420 to 1960 in front, banks of grass in it; the shore of the press is flat
    const soil = (x, z) => {
      const lagoon = ease(z, 330, 420) * (1 - ease(z, 1950, 2002)), bank = ease(noise(x / 260 + 9, z / 130), 0.56, 0.62) * (1 - ease(z, 1200, 1500)), calm = 1 - ease(z, 1900, 1980);
      return ((noise(x / 90, z / 90) - 0.5) * 2 + (noise(x / 23, z / 23) - 0.5) * 0.8) * calm - 3 * lagoon * (1 - bank) - 0.9 * (1 - calm);
    };
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), n = noise(x / 90, z / 90), f = noise(x / 23, z / 23);
      at.setY(i, soil(x, z));
      const green = 0.55 + f * 0.5, dry = ease(n, 0.35, 0.7);
      tint.set([(0.20 + dry * 0.16) * green, (0.22 + dry * 0.09) * green, (0.10 + dry * 0.07) * green], i * 3);
    }
    land.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    land.computeVertexNormals();
    const meadow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    meadow.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: filmNoise() };
      s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = position;");
      s.fragmentShader = `varying vec3 vAt; ${FILM}\n` + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= 0.55 + 0.6 * film4(vec3(vAt.x * 0.07, 1.0, vAt.z * 0.07)) + 0.45 * noise(vec3(vAt.x * 0.9, 2.0, vAt.z * 0.9));");
    };
    const field = new THREE.Mesh(land, meadow);
    field.receiveShadow = true;
    scene.add(field);
    // beyond it the coast goes on, and behind the pad lies the ocean: from high above no edge of the ground may show
    const wide = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    wide.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: filmNoise() };
      s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = position;");
      s.fragmentShader = `varying vec3 vAt; ${FILM}\n` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        vec2 at = vAt.xz; float big = film5(vec3(at * 0.0011, 3.0)), fine = film4(vec3(at * 0.012, 8.0)), shore = -3100.0 + (big - 0.5) * 2600.0;
        float sea = max(smoothstep(shore + 25.0, shore - 25.0, at.y), smoothstep(0.62, 0.64, film5(vec3(at * 0.0007 + 4.0, 11.0))) * smoothstep(2700.0, 3300.0, length(at)));
        float beach = smoothstep(shore + 130.0, shore + 40.0, at.y);
        vec3 soil_ = mix(vec3(0.19, 0.2, 0.095), vec3(0.3, 0.26, 0.15), smoothstep(0.35, 0.7, big)) * (0.5 + 0.9 * fine);
        diffuseColor.rgb = mix(mix(soil_, vec3(0.62, 0.55, 0.42), beach), vec3(0.035, 0.1, 0.15), sea);`);
    };
    const coast = new THREE.Mesh(new THREE.CircleGeometry(38000, 96).rotateX(-Math.PI / 2), wide);
    coast.position.y = -4.6;
    scene.add(coast);
    for (const s of [-1, 1]) p.box(74, 13, 28, concrete, [-4, -7.2, s * 25]);
    p.box(150, 1, 150, concrete, [0, 0.2, 0]);
    const lake = water(renderer, scene, new THREE.PlaneGeometry(5200, 1700).rotateX(-Math.PI / 2).translate(0, 0, 1190), -1.1, { deep: 0x14242c, wave: 0.03, size: phone ? 512 : 1024, strength: 0.9, scale: 0.3 });
    // reeds, grass and people at the near shore
    const seat = new THREE.Object3D(), spread = phone ? 0.6 : 1;
    const reeds = grass(scene, Array.from({ length: 620 * spread }, () => { const clump = Math.floor(random() * 26), x = -13 + clump + Math.sin(clump * 7) * 0.8 + (random() - 0.5) * 1.5; return [x, -1.02, 1997.5 + Math.sin(clump * 3.1) * 2.5 + (random() - 0.5) * 3.4, 0.8 + random() * 0.75]; }), { colour: 0x5c6630, blades: 11, wide: 0.024, lean: 0.4, spread: 0.12, wind: 0.09, seeds: 0.16, seed: 9 });
    const turf = grass(scene, Array.from({ length: 5200 * spread }, () => { const z = 2000 + random() ** 0.8 * 47, far = 2056 - z; return [(random() - 0.5) * (2.4 + far * 0.24), -0.95, z, (0.09 + random() ** 2 * 0.2) * (0.7 + 0.5 * noise(z * 0.7, 3))]; }), { colour: 0x6c7c38, blades: 13, wide: 0.05, lean: 0.8, spread: 0.55, wind: 0.05, seed: 4 });
    // the crowd of the press and of guests, in the light clothes of a Florida summer
    const crowd = [
      { x: -1.72, z: 2004.2, pose: "shade", shirt: true, coat: 0xd8dcd6, legs: 0x4a4438, seed: 3, turn: 0.12 }, { x: -0.98, z: 2005.2, skirt: true, coat: 0xc8843c, legs: 0xc8843c, hair: 0x6a4424, seed: 8, turn: -0.1, tall: 0.94 },
      { x: 1.62, z: 2004.0, pose: "camera", shirt: true, coat: 0x7c98ac, legs: 0x2e3036, seed: 5, turn: -0.08 }, { x: -0.52, z: 2005.6, child: true, tall: 0.68, pose: "point", shirt: true, coat: 0xb8342c, legs: 0x38465c, hair: 0x4a3018, seed: 6, turn: 0.05 },
      { x: 2.7, z: 2004.8, hat: 0xd8cca8, coat: 0x8c8470, legs: 0x5c5444, seed: 11, turn: 0.1 }, { x: -2.9, z: 2005.4, shirt: true, pose: "camera", coat: 0xe4e0d4, legs: 0x33383c, seed: 12, turn: -0.12 }, { x: 3.9, z: 2004.1, skirt: true, coat: 0x5c8c84, legs: 0x5c8c84, hair: 0x2a1c14, seed: 13, tall: 0.95 }, { x: -4.1, z: 2004.4, shirt: true, coat: 0x9cb0c4, legs: 0x4c4234, seed: 14 },
    ].slice(0, phone ? 6 : 8).map(({ x, z, turn = 0, ...o }) => { const g = person({ step: 0.021, ...o }); g.position.set(x, -0.95, z), g.rotation.y = turn, scene.add(g); return g; });
    // the big clock on the meadow of the press: it counts down to the moment the rocket lets go
    const clockFace = document.createElement("canvas"), pen = clockFace.getContext("2d");
    clockFace.width = 512, clockFace.height = 160;
    const clockMap = new THREE.CanvasTexture(clockFace);
    clockMap.colorSpace = THREE.SRGBColorSpace;
    const clock = new THREE.Group(), qc = parts(clock), dial = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.33), new THREE.MeshStandardMaterial({ map: clockMap, emissiveMap: clockMap, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.4 }));
    qc.box(1.2, 0.46, 0.3, new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.7 }), [0, 0.78, 0]), dial.position.set(0, 0.78, 0.153), clock.add(dial);
    for (const s of [-0.45, 0.45]) qc.box(0.07, 0.6, 0.07, m.metal ?? m.dark, [s, 0.28, 0]);
    clock.position.set(0.72, -0.97, 2004.6), clock.rotation.y = -0.05, scene.add(clock);
    let told = "";
    const count = (s) => {
      const n = Math.floor(Math.abs(s)), text = (s < 0 ? "-" : "+") + `00:00:${String(n).padStart(2, "0")}`;
      if (text === told) return;
      told = text, (pen.fillStyle = "#0c0d10"), pen.fillRect(0, 0, 512, 160), (pen.fillStyle = "#ffd890"), (pen.font = "700 104px Consolas, monospace"), (pen.textAlign = "center"), (pen.textBaseline = "middle"), pen.fillText(text, 256, 86), (clockMap.needsUpdate = true);
    };
    const rocket = saturnV(), { arms, holds, masts } = tower(scene), fire = flame();
    rocket.position.y = 11;
    rocket.add(fire.mesh);
    scene.add(rocket);
    const glare = light(60, "rgba(255,235,200,0.6)", "rgba(255,120,20,0)", "rgba(255,170,70,0.16)");
    rocket.add(glare);
    const lamp = new THREE.PointLight(0xffa050, 0, 0, 1.2);
    rocket.add(lamp);
    // smoke in two banks out of the trench, the pillar behind the rocket, ice that falls off the cold tanks, and breath of oxygen
    const n = phone ? 260 : 460, smoke = billows(scene, n, { sun, sunColour: 0xffe8c8, sky: 0xa8bcd8, below: 0x8a7c70, grain: 1.5, soft: 1.4, fog: 0.00008, fogColour: 0x9cb2c8 });
    smoke.all.forEach((o, i) => Object.assign(o, { born: FIRE - 0.2 + (i / n) ** 1.7 * 26, a: random(), q: random(), c: random(), side: i % 2 ? 1 : -1 }));
    const pm = phone ? 90 : 160, plume = billows(scene, pm, { sun, sunColour: 0xffe8c8, sky: 0xa8bcd8, below: 0xb08860 });
    plume.all.forEach((o, i) => Object.assign(o, { k: i / pm, a: random(), q: random(), r: 0.75, g: 0.7, b: 0.66 }));
    const vapour = billows(scene, 26, { sun, sunColour: 0xffffff, sky: 0xc0d0e8, below: 0xa8b0b8, soft: 2.2 });
    vapour.all.forEach((o, i) => Object.assign(o, { k: i / 26, y: 0, own: 55 + (i % 3) * 17, a: random() }));
    const iceN = phone ? 260 : 500, ice = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.3 }), iceN);
    // sheets of water that shoot out of the nozzles round the hole to tame the noise, and turn to steam
    const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshStandardMaterial({ color: 0xe8f2fa, roughness: 0.2, transparent: true, opacity: 0.55 }), phone ? 700 : 1300), jetsOf = Array.from({ length: drops.count }, (_, i) => { const n = i % 12, s = n < 6 ? 1 : -1; return { x: -10 + (n % 6) * 3.6, z: s * 11.6, s, own: random(), a: (random() - 0.5) * 0.5, b: random() }; });
    drops.frustumCulled = false, scene.add(drops);
    const steam = billows(scene, phone ? 40 : 70, { sun, sunColour: 0xfff0dc, sky: 0xb4c4dc, below: 0xa09488, soft: 1.8 });
    steam.all.forEach((o) => Object.assign(o, { q: random(), a: random(), c: random() }));
    const flakes = Array.from({ length: iceN }, () => [random() * 6.2832, 12 + random() * 74, random() * 5, 0.05 + random() ** 3 * 0.4, random()]);
    ice.frustumCulled = false;
    scene.add(ice);
    // height above the pad after the hold-down arms let go: barely more thrust than weight at first
    const climb = (s) => (s <= 0 ? 0 : 0.95 * s * s + 0.021 * s ** 3);
    const eye = V(0, 0, 0), aim = V(0, 0, 0);
    return {
      bloom: [0.4, 0.5, 0.95],
      watch(now, cam) {
        // (the cut to the tower goes back to the moment of the start)
        const t = now, T = t >= 35 && t < 41 ? t - 12.8 : t, power = ease(t, FIRE - 0.1, FIRE + 1.6), up = climb(T - GO), y = 11 + up;
        rocket.position.y = y;
        rocket.rotation.z = -0.012 * ease(T, GO + 1, GO + 5) * (1 - ease(T, GO + 9, GO + 14));
        fire.uniforms.uTime.value = now;
        fire.uniforms.uPower.value = power * (0.93 + 0.07 * Math.sin(now * 53));
        fire.uniforms.uLong.value = 52 + 68 * ease(up, 20, 160) + 120 * ease(up, 160, 900);
        fire.uniforms.uFloor.value = y - 0.6;
        glare.position.y = -7;
        glare.material.opacity = power * (t > 11 && t < 15.5 ? 0 : 1);
        renderer.toneMappingExposure = t > 11 && t < 15.5 ? 0.92 - 0.34 * power : 1;
        glare.scale.setScalar(60 + 40 * ease(up, 0, 300) + Math.sin(now * 41) * 5);
        lamp.intensity = power * (t < 15.5 ? 1300 : 3000) * (1 + 0.15 * Math.sin(now * 37));
        lamp.position.y = -14;
        arms.forEach((arm, i) => (arm.rotation.y = -(i % 2 ? -1 : 1) * 1.25 * ease(T, i < 2 ? 9 : GO - 0.2, i < 2 ? 12 : GO + 3)));
        const ground = 1 - ease(up, 60, 420);
        for (const o of smoke.all) {
          const age = T - o.born;
          o.alpha = 0;
          if (age < 0 || (o.born > GO + 8 && o.a > 0.35)) continue;
          // shot out sideways through the trench, slowed by the air, then rising in towers
          const run = (130 + 330 * o.a) * (1 - Math.exp(-age * 0.42)), rise = age * (2 + o.q * 5) + Math.max(0, age - 3) ** 1.4 * o.q * 3.4;
          o.x = o.side * (14 + run) + (o.c - 0.5) * 30;
          o.z = (o.q - 0.5) * (26 + run * 0.62);
          o.y = 3 + rise + o.c * 6;
          o.size = 14 + Math.min(age, 16) * (5 + o.a * 6);
          o.alpha = Math.min(1, age * 2.5) * 0.9 * (1 - ease(age, 20, 34));
          o.heat = Math.max(0, 0.5 - age * (1.3 - o.c * 0.6)) * power;
          o.r = 0.8, o.g = 0.77, o.b = 0.74;
          o.turn = o.c * 6 + age * (o.a - 0.5) * 0.25;
        }
        smoke.uniforms.uFire.value.set(0, y - 20, 0);
        smoke.uniforms.uFirePower.value = power * (t >= 11 && t < 15.5 ? 1.2 : 0.62) * ground;
        smoke.done(cam);
        for (const o of plume.all) {
          // the trail: every puff was left where the flame ended a moment ago
          const age = o.k * 11, s = T - GO - age, h = climb(s);
          o.alpha = 0;
          if (s < 1.5 || h < 40) continue;
          o.x = (o.a - 0.5) * (6 + age * 3), o.z = (o.q - 0.5) * (6 + age * 3), o.y = 11 + h - 70 - fire.uniforms.uLong.value * 0.6;
          if (o.y < 4) continue;
          o.size = 7 + age * 3.8;
          o.alpha = 0.6 * ease(age, 0, 0.8) * (1 - ease(age, 7, 11));
          o.heat = Math.max(0, 0.62 - age * 0.42);
          o.turn = o.a * 6 + age * 0.2;
        }
        plume.done(cam);
        for (const o of vapour.all) {
          const k = (o.k + now * 0.13) % 1;
          o.x = 5 + k * 16, o.z = 4 + k * 7, o.y = y - 11 + o.own - k * 7;
          o.size = 1.2 + k * 5, o.alpha = 0.22 * Math.sin(Math.PI * k) * (1 - ease(t, GO, GO + 2)) * (t > 11 && t < 15.5 ? 0 : 1), o.turn = o.a * 6 + k;
        }
        vapour.done(cam);
        flakes.forEach(([a, h, lag, size, v], i) => {
          const s = T - FIRE - 0.6 - lag * 2.4, fall = Math.max(0, s) ** 2 * 4.9, own = 11 + climb(FIRE + 0.6 + lag * 2.4 - GO) + h - fall, r = 5.3 + Math.max(0, s) * (0.6 + v * 1.6);
          seat.position.set(Math.cos(a) * r, own, Math.sin(a) * r);
          seat.rotation.set(a + s * 5, s * 7, 0);
          seat.scale.setScalar(s > 0 && own > 8 ? size : 0);
          seat.updateMatrix();
          ice.setMatrixAt(i, seat.matrix);
        });
        ice.instanceMatrix.needsUpdate = true;
        // the claws let go and swing back, the masts fold away
        holds.forEach((h) => (h.userData.claw.rotation.z = -1.1 * ease(T, GO - 0.1, GO + 0.7)));
        masts.forEach((h) => (h.rotation.x = -0.75 * ease(T, GO - 0.2, GO + 1.4)));
        const wet = ease(T, FIRE - 2.4, FIRE - 1.2) * (1 - ease(up, 60, 160));
        drops.visible = wet > 0 && (t < 15.5 || t >= 35);
        if (drops.visible) jetsOf.forEach((d, i) => {
          const s = ((d.own + now * 1.15) % 1) * 0.95, v = 7 + d.b * 6;
          seat.position.set(d.x + d.a * v * s, 11 + 5 * s - 9 * s * s, d.z - d.s * v * s);
          seat.rotation.set(d.s * (5 - 18 * s) * 0.07, d.a, 0), seat.scale.set(1, 1, (0.35 + d.b * 0.6) * wet), seat.updateMatrix(), drops.setMatrixAt(i, seat.matrix);
        }), (drops.instanceMatrix.needsUpdate = true);
        for (const o of steam.all) {
          const k = (o.q + now * (0.25 + o.c * 0.2)) % 1, side = o.a < 0.5 ? 1 : -1;
          o.x = -14 + o.c * 26, o.z = side * (8.5 + k * 9), o.y = 10.6 + k * (3 + o.c * 8), o.size = 1.2 + k * 5, o.turn = o.a * 9 + k * 1.4, o.heat = 0;
          o.r = o.g = 0.95, o.b = 1, o.alpha = drops.visible ? wet * (t < 15.5 ? 0.09 : 0.4) * Math.sin(3.1416 * k) : 0;
        }
        steam.uniforms.uFire.value.set(0, y - 4, 0), steam.uniforms.uFirePower.value = power * (t < 15.5 ? 0.5 : 1.1), steam.done(cam);
        count(T - GO);
        reeds.uniforms.uTime.value = turf.uniforms.uTime.value = now;
        // the cuts: along the rocket, the fire from close by, over the heads of the press, back at the tower, and after it into the sky
        const tall = cam.aspect < 1;
        let shake = 0;
        if (t < 11) {
          const u = ease(t, -3, 13);
          eye.set(46 - u * 8, 8 + u * 96, 62 - u * 20);
          aim.set(-2, 22 + u * 80, 0);
          lens(cam, tall ? 62 : 48);
          shake = 0.02;
        } else if (t < 15.5) {
          // on the platform, right beside the bells, as the engines catch fire
          const u = (t - 11) / 4.5;
          eye.set(11.5 + u * 3.4, 18.5 + u * 1.5, tall ? 21 + u * 4 : 17 + u * 4);
          aim.set(-0.6, 13.2 + u * 1.2, 0);
          lens(cam, tall ? 64 : 58);
          shake = 0.08 + power * 1.5;
        } else if (t < 35) {
          const zoom = tall ? 8.6 : 5.6, blast = t > THUNDER ? 0.35 + Math.exp(-(t - THUNDER) * 0.35) : 0;
          eye.set(0.4, 1.4, 2056);
          // the eye keeps the rocket in the upper half and the water in the lower one
          aim.set(0, 34 + Math.max(0, up - 40) * 0.86, 0);
          lens(cam, zoom + ease(up, 40, 260) * (tall ? 2.6 : 3));
          shake = blast * 0.9;
          crowd.forEach((g, i) => (g.position.y = -0.9 + (t > THUNDER ? Math.abs(tremble(now + i)) * 0.004 : 0)));
        } else if (t < 41) {
          eye.set(74, 6, 92);
          aim.set(0, y + 38, 0);
          lens(cam, tall ? 74 : 58);
          shake = 1.6;
        } else {
          const u = 9 * (1 - Math.exp(-(t - 41) / 9)) * 1.4; // (comes to rest, or it would fly into the rocket)
          eye.set(210 - u * 4, y - 60 + u * 3, 250 - u * 3);
          aim.set(0, y - 16, 0);
          lens(cam, tall ? 50 : 40);
          shake = 0.7;
        }
        cam.position.copy(eye);
        heaven.position.set(eye.x, Math.max(0, eye.y - 300), eye.z); // the sky goes along, or the rocket would fly out of it
        const far = eye.distanceTo(aim) * 0.0035 * shake * (t < 35 && t > 15.5 ? 0.32 : 1);
        cam.lookAt(aim.x + tremble(now) * far, aim.y + tremble(now + 9) * far, aim.z);
        cam.rotation.z += tremble(now + 5) * 0.0025 * shake;
        for (const g of [reeds.mesh, turf.mesh, clock, ...crowd]) g.visible = t >= 15.5 && t < 35;
        lake.mesh.visible = t < 41;
        if (t >= 15.5 && t < 35) lake.draw(now, cam);
        // silence, until the sound has come the whole way
        const loud = t < 11 ? 0.05 : t < 15.5 ? 0.12 + power * 0.88 : t < THUNDER ? 0 : t < 41 ? 1 : 1 - ease(t, 44, 60) * 0.6;
        noiseOf.rumble(loud * 0.95 * (0.8 + 0.2 * Math.sin(now * 23)), 110);
        noiseOf.hiss(loud > 0.5 ? 0.9 * loud * (0.6 + 0.4 * Math.abs(Math.sin(now * 17) * Math.sin(now * 7.3))) : 0, 900);
        noiseOf.hit("spark", t, FIRE, { volume: 0.9, pitch: 80, long: 2, sharp: 1100 });
        noiseOf.hit("bang", t, THUNDER, { volume: 1, pitch: 70, long: 3, sharp: 900 });
      },
      dispose: () => (noiseOf.stop(), lake.dispose()),
    };
  },
};
