// Asteroids near the Earth: Bennu (walking on rubble) and Apophis passing the Earth in 2029.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, skyBody, mirror, materials, parts, glow, crease } from "./kit.js";
import { sign } from "../walk.js";
import { tag, livingEarth, satellite } from "./extras.js";

// a whole small body: a lumpy ball of rubble
function rubble(radius, maps, colour, count, seed, stretch = [1, 1, 1]) {
  const group = new THREE.Group(), random = rand(seed);
  const shape = (v) => {
    const n = v.clone().normalize();
    const k = 1 + (noise(n.x * 2.3 + seed, n.y * 2.3 + n.z * 1.7) - 0.5) * 0.3 + (noise(n.z * 6 + seed, n.x * 6 - n.y * 5) - 0.5) * 0.09;
    return n.multiplyScalar(radius * k);
  };
  const ball = new THREE.IcosahedronGeometry(1, 40);
  const at = ball.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    const p = shape(v);
    at.setXYZ(i, p.x * stretch[0], p.y * stretch[1], p.z * stretch[2]);
  }
  crease(ball, 0.5);
  const material = new THREE.MeshStandardMaterial({ color: colour, map: maps.map, normalMap: maps.normalMap, roughness: 0.95 });
  group.add(new THREE.Mesh(ball, material));
  const rock = new THREE.IcosahedronGeometry(1, 4);
  const rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    v.fromBufferAttribute(rp, i);
    v.multiplyScalar(0.7 + noise(v.x * 3, v.y * 3 + v.z) * 0.6);
    rp.setXYZ(i, v.x, v.y, v.z);
  }
  crease(rock);
  const boulders = new THREE.InstancedMesh(rock, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.92, }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const p = shape(V(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1));
    p.set(p.x * stretch[0], p.y * stretch[1], p.z * stretch[2]);
    const s = radius * (0.008 + random() ** 4 * 0.11);
    q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6));
    m.compose(p, q, V(s, s * 0.7, s * 0.85));
    boulders.setMatrixAt(i, m);
    boulders.setColorAt(i, c.setScalar(0.65 + random() * 0.7));
  }
  group.add(boulders);
  return group;
}

const DARK = { base: [78, 74, 70], spread: 34, stones: 1500, pits: 40, seed: 61 };

// OSIRIS-REx taking its sample on 20 October 2020, at its real size: it comes down, the arm sinks half a metre into the loose ground, a puff
// of nitrogen throws up stones and grains, and it backs away while they drift off. (The descent is drawn much quicker than it was.)
function sampling(scene, ground_, x, z, lang, maps) {
  const floor = ground_(x, z), m = materials(), craft = new THREE.Group(), p = parts(craft);
  // the origin of the craft is the foot of its arm
  p.cyl(0.2, 0.24, 0.14, m.metal, [0, 0.07, 0]);
  p.cyl(0.13, 0.13, 0.09, m.dark, [0, 0.18, 0]);
  p.rod([0, 0.2, 0], [0.5, 1.6, 0], 0.045, m.metal);
  p.rod([0.5, 1.6, 0], [0, 2.9, 0], 0.045, m.metal);
  p.cyl(0.09, 0.09, 0.16, m.gold, [0.5, 1.6, 0], [Math.PI / 2, 0, 0]);
  p.box(1.9, 1.6, 1.9, m.gold, [0, 3.7, 0]);
  p.box(1.5, 0.12, 1.5, m.white, [0, 4.56, 0]);
  p.cyl(0.85, 0.12, 0.3, m.white, [0, 4.85, 0]);
  p.rod([0, 4.85, 0], [0, 5.35, 0], 0.025, m.metal);
  for (const side of [-1, 1]) {
    p.rod([side * 0.95, 3.7, 0], [side * 1.35, 3.9, 0], 0.05, m.metal);
    p.box(1.7, 0.05, 1.35, m.panel, [side * 2.15, 4.15, 0], [0.55, 0, side * 0.28]);
  }
  craft.traverse((o) => (o.castShadow = true));
  craft.rotation.y = -0.7;
  scene.add(craft);
  // what flies up: broken dark stones of many sizes, a few of them large, and a spray of fine grains that catches the Sun
  const random = rand(91), v3 = new THREE.Vector3();
  const shapes = [0, 1, 2, 3].map((k) => {
    // a lump with flat breaks: pushed in and out, longer one way than the others
    const g = new THREE.IcosahedronGeometry(1, 2), at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      v3.fromBufferAttribute(at, i);
      let r = 0.45 + noise(v3.x * 1.7 + k * 9, v3.y * 1.7 + v3.z) * 0.9 + noise(v3.z * 4 + k, v3.x * 4 - v3.y * 2) * 0.35;
      if (r > 1.05) r = 1.05 + (r - 1.05) * 0.2;
      at.setXYZ(i, v3.x * r * 1.25, v3.y * r * 0.75, v3.z * r);
    }
    g.computeVertexNormals(); // (each face by itself: sharp edges)
    return g;
  });
  const stone = new THREE.MeshStandardMaterial({ color: 0xffffff, map: maps.map, normalMap: maps.normalMap, roughness: 0.8, emissive: 0x2e281f, flatShading: true });
  const way = (fast) => {
    const a = random() * 6.2832, up = 0.25 + random() ** 0.7 * 1.2, speed = fast * (0.35 + random() ** 2);
    return { a, v: V(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)).multiplyScalar(speed), r: random() * 0.45 };
  };
  const PER = 150, colour = new THREE.Color();
  const debris = shapes.map((shape) => {
    const mesh = new THREE.InstancedMesh(shape, stone, PER);
    mesh.frustumCulled = false;
    const flight = Array.from({ length: PER }, (_, i) => {
      // mostly gravel, a few blocks as large as a head
      const size = i < 4 ? 0.26 + random() * 0.18 : 0.035 + random() ** 3 * 0.17;
      mesh.setColorAt(i, colour.setHSL(0.07 + random() * 0.03, 0.1 + random() * 0.12, 0.55 + random() * 0.35));
      return { ...way(i < 4 ? 0.55 : 1.35), size, turn: V(random() * 6, random() * 6, random() * 6), spin: V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(i < 4 ? 1.2 : 4), late: random() * 0.45 };
    });
    return { mesh, flight };
  });
  const GRAINS = 2600, grains = Array.from({ length: GRAINS }, () => ({ ...way(2.4), late: random() * 0.9 }));
  const spray = new THREE.BufferGeometry();
  spray.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GRAINS * 3), 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  const pen = dot.getContext("2d"), fade = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
  fade.addColorStop(0, "rgba(255,255,255,1)"), fade.addColorStop(0.5, "rgba(255,255,255,0.8)"), fade.addColorStop(1, "rgba(255,255,255,0)");
  pen.fillStyle = fade, pen.fillRect(0, 0, 32, 32);
  const fine = new THREE.Points(spray, new THREE.PointsMaterial({ color: 0xa99d90, map: new THREE.CanvasTexture(dot), size: 0.032, transparent: true, depthWrite: false }));
  fine.frustumCulled = false;
  // where something is after s seconds: the push dies away as the gas thins, then it drifts on and hardly falls
  const fly = (f, s, out) => {
    const d = s * 0.55 + (1 - Math.exp(-s * 2.2)) * 0.75;
    return out.set(x + Math.cos(f.a) * f.r + f.v.x * d, floor + 0.05 + f.v.y * d - 0.01 * s * s, z + Math.sin(f.a) * f.r + f.v.z * d);
  };
  const dust = Array.from({ length: 22 }, () => ({ s: glow(1, [[0, "rgba(150,138,124,0.55)"], [0.5, "rgba(130,120,108,0.22)"], [1, "rgba(120,110,100,0)"]], THREE.NormalBlending), a: random() * 6.2832, out: 0.3 + random() * 0.9, up: 0.1 + random() * 0.7 }));
  const gas = glow(1, [[0, "rgba(255,255,255,1)"], [0.3, "rgba(215,235,255,0.6)"], [1, "rgba(190,220,255,0)"]]);
  scene.add(...debris.map((d) => d.mesh), fine, gas, ...dust.map((d) => d.s));
  const notes = (lang === "de" ? ["20. Oktober 2020: Anflug", "Stickstoff wirbelt Steine auf", "121 g zur Erde, 2023"] : ["20 October 2020: approach", "Nitrogen throws up stones", "121 g to the Earth, 2023"]).map((t) => sign(t));
  const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: notes[0], transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  board.scale.set(4.2, 1.05, 1);
  board.position.set(x, floor + 7.3, z);
  scene.add(board);
  const all = [craft, fine, gas, board, ...debris.map((d) => d.mesh), ...dust.map((d) => d.s)], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), here = V(0, 0, 0), big = V(1, 1, 1);
  let from = null;
  return (now, on) => {
    for (const o of all) o.visible = !!on;
    if (!on) return (from = null);
    from ??= now;
    const t = (now - from) % 17, touch = 5.5, since = t - touch;
    // down, slower as it nears; in; a moment; up and away
    let y;
    if (t < touch) y = floor + 7 * (1 - t / touch) ** 1.8;
    else if (since < 1.1) y = floor - 0.48 * Math.sin(Math.min(1, since / 0.7) * 1.5708);
    else y = floor - 0.48 + 0.32 * (since - 1.1) ** 1.9;
    craft.position.set(x, y, z);
    craft.visible = y < floor + 30;
    const burst = since - 0.35;
    const still = Math.min(1, (17 - t) / 2); // gone before it begins again
    for (const { mesh, flight } of debris) {
      mesh.visible = burst > 0;
      flight.forEach((f, i) => {
        const age = Math.max(0, burst - f.late), k = age > 0 ? f.size * still : 0;
        q.setFromEuler(e.set(f.turn.x + f.spin.x * age, f.turn.y + f.spin.y * age, f.turn.z + f.spin.z * age));
        M.compose(fly(f, age, here), q, big.setScalar(k));
        mesh.setMatrixAt(i, M);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    fine.visible = burst > 0;
    if (fine.visible) {
      const at = spray.attributes.position;
      grains.forEach((f, i) => {
        const age = burst - f.late;
        if (age > 0) fly(f, age, here);
        else here.set(x, floor - 1, z);
        at.setXYZ(i, here.x, here.y, here.z);
      });
      at.needsUpdate = true;
      fine.material.opacity = Math.max(0, 1 - burst / 9) * still;
    }
    for (const d of dust) {
      const grow = burst > 0 ? 1 - Math.exp(-burst * 0.7) : 0;
      d.s.position.set(x + Math.cos(d.a) * d.out * grow * 3.2, floor + 0.2 + d.up * grow * 2.6, z + Math.sin(d.a) * d.out * grow * 3.2);
      d.s.scale.setScalar(0.4 + grow * 2.4);
      d.s.material.opacity = burst > 0 ? Math.max(0, 1 - burst / 8) : 0;
    }
    const puff = since > 0.2 && since < 1.6 ? Math.sin(((since - 0.2) / 1.4) * Math.PI) : 0;
    gas.position.set(x, floor + 0.15, z);
    gas.scale.setScalar(0.5 + puff * 3.4);
    gas.material.opacity = puff;
    board.material.map = notes[t < touch ? 0 : t < 10 ? 1 : 2];
  };
}

export const bennu = {
  place: { de: "Probenstelle Nightingale", en: "Nightingale sample site" },
  id: "bennu", gravity: 0.00006, simGravity: 0.00006, push: 0.1, speed: 1.3, reach: 40, pitch: -0.1,
  spots: [[0, -5, 3], [-9, -3, 3.5], [7, -12, 4], [-5, -14, 3.5], [3, -19, 3.5]],
  exposure: 1.05,
  blocks: [[9, -15, 4]],
  // on the tour: back and to the side of the mark, so that the probe and its whole way down are in sight, for one full round of it
  tourShots: { 2: { x: 2.4, z: -4.2, yaw: -0.72, pitch: 0.12, fov: 82 } },
  linger: { 2: 14 },
  height: heightOf({ seed: 33, rough: 1.3, bumps: 70, radius: 245, craters: [[7, -12, 4, 0.8]] }),
  text: {
    de: { title: "Asteroid Bennu", landing: "Landung auf Bennu, nur etwa 490 m breit.", note: "Schau zum Horizont: der Asteroid ist so klein, dass der Boden sichtbar wegkrümmt.", jumped: "Vorsicht: schon 20 cm pro Sekunde reichen, um nie zurückzukommen. Dies ist nur ein Tippen.",
      spots: [["Fast keine Schwerkraft", "Du wiegst hier so viel wie auf der Erde eine einzige Weintraube."], ["Geröll", "Dunkel wie Kohle und so locker, dass der Arm der Sonde rund einen halben Meter einsank."], ["Probenentnahme", "2020 tauchte der Arm von OSIRIS-REx in den Boden, Stickstoff wirbelte Steine auf. 2023 landeten 121 g davon auf der Erde."], ["Bausteine des Lebens", "In den Proben stecken wasserhaltige Tonminerale, 14 Aminosäuren, die auch das Leben benutzt, und alle fünf Basen unseres Erbguts."], ["Termin 2182", "Bennu könnte die Erde treffen: am 24. September 2182, mit einer Chance von etwa 1 zu 2.700. Die Messungen von OSIRIS-REx machen die Bahn so genau bekannt."]] },
    en: { title: "Asteroid Bennu", landing: "Landing on Bennu, only about 490 m wide.", note: "Look at the horizon: the asteroid is so small that the ground visibly curves away.", jumped: "Careful: 20 cm a second is enough never to come back. This is just a tap.",
      spots: [["Almost no gravity", "You weigh here as much as a single grape does on the Earth."], ["Rubble", "Dark as coal and so loose that the probe’s arm sank in about half a metre."], ["Sampling", "In 2020 the arm of OSIRIS-REx dipped into the ground and nitrogen threw up stones. In 2023, 121 g of it landed on the Earth."], ["Building blocks of life", "The samples hold clay minerals that carry water, 14 of the amino acids life uses, and all five bases of our genetic code."], ["A date in 2182", "Bennu could hit the Earth: on 24 September 2182, with a chance of about 1 in 2,700. The measurements of OSIRIS-REx are why its path is known so well."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, height } = ctx;
    const sun = V(0.6, 0.5, 0.55).normalize();
    scene.add(stars(phone ? 2500 : 4500), sunDisc(sun, 0.53));
    scene.add(new THREE.HemisphereLight(0x8a93a8, 0x403c38, 0.3));
    sunLight(scene, sun, 0xfff3e2, 3.6, phone);
    const maps = surfaceMaps(DARK, 270, phone ? 512 : 1024);
    scene.add(ground(height, maps, null, phone, 405));
    const rock = surfaceMaps({ ...DARK, stones: 300, pits: 30 }, 1, 512);
    // broken, but with the edges worn: rubble that has been shaken for a very long time
    const common = { sharp: true, fine: !phone, maps: rock, color: 0x4e4944 };
    scene.add(stones(height, { ...common, count: phone ? 1500 : 3000, near: 1, far: 25, small: 0.04, big: 0.3, seed: 2 }));
    scene.add(stones(height, { ...common, count: phone ? 300 : 600, near: 4, far: 60, small: 0.2, big: 1.3, seed: 6 }));
    scene.add(stones(height, { ...common, count: 36, near: 22, far: 75, small: 0.8, big: 3.6, seed: 12 }));
    scene.add(skyBody("earth_day.jpg", V(-0.55, 0.3, -0.78).normalize(), 0.35));
    mirror(renderer, scene, 0x05070d, 0x4a4540, sun);
    const take = sampling(scene, height.surface ?? height, 9.8, -11.8, ctx.lang, rock);
    return { update: (dt, now, rig) => take(now, rig && Math.hypot(rig.position.x - 7, rig.position.z + 12) < 13) };
  },
};

// a near rock seen from close by: two lobes as radar showed them, craters, ridges, and thousands of boulders
export function hero(phone) {
  const random = rand(77), group = new THREE.Group();
  const craters = Array.from({ length: 70 }, () => [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.06 + random() ** 3 * 0.5]);
  const shape = (d) => {
    const lobes = 1 + 0.42 * d.x * d.x - 0.3 * Math.exp(-(((d.x - 0.12) / 0.2) ** 2));
    let k = lobes + (noise(d.x * 2.1 + 3, d.y * 2.1 + d.z * 1.3) - 0.5) * 0.34 + (noise(d.z * 5.3, d.x * 5.3 - d.y * 4.1) - 0.5) * 0.15 + (noise(d.y * 14, d.z * 14 + d.x * 9) - 0.5) * 0.055;
    let dark = 0;
    for (const [c, r] of craters) {
      const q = d.distanceTo(c) / r;
      if (q < 1.6) (k += (q < 1 ? (q * q - 1) * r * 0.2 : 0) + r * 0.06 * Math.exp(-(((q - 1) / 0.22) ** 2))), q < 1 && (dark += (1 - q) * 0.18);
    }
    // two lobes of unequal size with a waist between them, as the radar echoes suggest
    const waist = Math.exp(-(((d.x - 0.16) / 0.24) ** 2));
    k *= (1 - waist * 0.3) * (d.x > 0.16 ? 0.95 : 1.1);
    dark -= waist * 0.06; // fine loose stuff gathers in the waist
    return [k, dark];
  };
  const ball = new THREE.SphereGeometry(1, phone ? 200 : 320, phone ? 150 : 240);
  const at = ball.attributes.position, colours = new Float32Array(at.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize();
    const [k, dark] = shape(v);
    const tone = 0.8 + noise(v.x * 7, v.y * 7 + v.z * 3) * 0.45 - dark;
    colours.set([tone * 1.04, tone, tone * 0.95], i * 3);
    at.setXYZ(i, v.x * k, v.y * k * 0.74, v.z * k * 0.7);
  }
  crease(ball, 0.5);
  ball.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const maps = surfaceMaps({ base: [150, 134, 116], spread: 40, stones: 500, pits: 80, regolith: 1800, seed: 9 }, 3, 1024);
  group.add(new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, normalScale: new THREE.Vector2(1.6, 1.6), vertexColors: true, roughness: 0.92 })));
  const rock = new THREE.IcosahedronGeometry(1, 4), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    v.fromBufferAttribute(rp, i);
    v.multiplyScalar(0.45 + noise(v.x * 3, v.y * 3 + v.z) * 1.1);
    rp.setXYZ(i, v.x, v.y, v.z);
  }
  crease(rock);
  const count = phone ? 1400 : 2600;
  const boulders = new THREE.InstancedMesh(rock, new THREE.MeshStandardMaterial({ color: 0x9c8b7a, roughness: 0.9, }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const d = V(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    const [k] = shape(d), size = 0.008 + random() ** 7 * 0.11;
    q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6));
    m.compose(V(d.x * k, d.y * k * 0.74, d.z * k * 0.7), q, V(size, size * 0.7, size * 0.85));
    boulders.setMatrixAt(i, m);
    boulders.setColorAt(i, c.setScalar(0.65 + random() * 0.6));
  }
  group.add(boulders);
  return group;
}

export const apophis = {
  id: "apophis", watch: true, period: 58,
  text: {
    de: { title: "Apophis, 13. April 2029", story: [[0, "Ein Besucher", "Der Asteroid Apophis, rund 340 m groß, kommt auf die Erde zu. Er wird sie sicher verfehlen. Radarechos deuten auf zwei zusammengewachsene Brocken."], [12, "Näher als manche Satelliten", "Rund 32.000 km über dem Boden: Wettersatelliten kreisen weiter draußen."], [24, "Mit bloßem Auge", "In Europa und Afrika wird man ihn am Abendhimmel als wandernden Lichtpunkt sehen."], [35, "Umgelenkt", "Die Erdschwere biegt seine Bahn deutlich um: Grau siehst du, wohin er ohne die Erde geflogen wäre. Der Asteroid ist hier stark vergrößert."], [46, "Ein Glücksfall", "Die NASA-Sonde OSIRIS-APEX soll kurz danach bei ihm ankommen und prüfen, ob die Erdschwere auf ihm Felsen verrutscht hat. Die ESA will mit der Sonde Ramses schon während des Vorbeiflugs dabei sein."]] },
    en: { title: "Apophis, 13 April 2029", story: [[0, "A visitor", "The asteroid Apophis, about 340 m across, is coming towards the Earth. It will surely miss. Radar echoes hint at two lumps grown together."], [12, "Closer than some satellites", "About 32,000 km above the ground: weather satellites orbit farther out."], [24, "To the naked eye", "From Europe and Africa it will be seen as a moving point in the evening sky."], [35, "Deflected", "The Earth's gravity bends its path a lot: grey shows where it would have gone without the Earth. The asteroid is greatly enlarged here."], [46, "A lucky chance", "NASA's probe OSIRIS-APEX is due to reach it soon after and see whether the Earth's pull has shifted rocks on it. ESA means to be there during the flyby already, with its probe Ramses."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const sun = V(-0.35, 0.35, 0.87).normalize(); // from the side the eye rides on: the Earth shows its day side
    scene.add(stars(phone ? 2500 : 4500), sunDisc(sun, 0.53));
    scene.add(new THREE.HemisphereLight(0x6070a0, 0x282420, 0.22));
    sunLight(scene, sun, 0xfff2e0, 3.6, phone, 12);
    const back = new THREE.DirectionalLight(0x6fa8ff, 1.4); // the blue shine of the Earth on the dark side
    back.position.set(0.3, -0.2, -1);
    scene.add(back);
    // true measures: radius of the Earth 6371 km = 10 units; satellites 36,000 km up, the Moon 384,400 km out
    const earth = livingEarth(10, sun, phone);
    // the thin blue skin of air round the planet
    const air = glow(29, [[0, "rgba(90,160,255,0)"], [0.66, "rgba(90,160,255,0)"], [0.694, "rgba(150,205,255,0.9)"], [0.735, "rgba(80,145,255,0.32)"], [0.86, "rgba(50,100,255,0.07)"], [1, "rgba(0,0,0,0)"]]);
    scene.add(air);
    const GEO = 10 * (42164 / 6371);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(GEO, 0.05, 6, 256), new THREE.MeshBasicMaterial({ color: 0x6aa0e0, transparent: true, opacity: 0.7 }));
    ring.rotation.x = Math.PI / 2;
    const sats = [0.55, 1.15, 1.5, 1.9, 2.5, 3.6, 4.7, 5.6].map((a) => {
      const s = satellite(0.7);
      s.position.set(Math.cos(a) * GEO, 0, Math.sin(a) * GEO);
      s.rotation.y = -a;
      scene.add(s);
      return s;
    });
    const moon = skyBody("moon.jpg", V(0.62, 0.1, -0.78).normalize(), (2 * Math.asin(1737 / 384400) * 180) / Math.PI, 603);
    const rock = hero(phone);
    const R = 10 * ((6371 + 32000) / 6371);
    const way = new THREE.CatmullRomCurve3([V(-150, 8, 20), V(-85, 4, 42), V(-40, 1, R * 0.85), V(0, 0, R), V(40, -2, R * 0.8), V(72, -8, 8), V(95, -16, -55)]);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(way.getPoints(240)), new THREE.LineBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.55 }));
    // the way it would have gone without the Earth: straight on, as it came in
    const before = way.getPoint(0.36), heading = way.getTangent(0.36);
    const straight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([before, before.clone().addScaledVector(heading, 190)]),
      new THREE.LineDashedMaterial({ color: 0xaab4c8, dashSize: 2.2, gapSize: 1.6, transparent: true, opacity: 0 }));
    straight.computeLineDistances();
    scene.add(earth, ring, moon, rock, line, straight);
    const word = lang === "de";
    const names = [
      tag(scene, "Apophis", V(0, 0, 0), 0.55),
      tag(scene, word ? "Wettersatelliten: 36.000 km" : "Weather satellites: 36,000 km", V(GEO * 0.75, 3.4, GEO * 0.68), 2),
      tag(scene, word ? "Der Mond" : "The Moon", moon.position.clone().add(V(0, -13, 0)), 9),
    ];
    mirror(renderer, scene, 0x05070d, 0x203050, sun);
    return {
      bloom: [0.6, 0.6, 0.8],
      watch(now, cam) {
        const u = (now % 58) / 58;
        way.getPointAt(u, rock.position);
        rock.rotation.set(0.35 + now * 0.05, now * 0.14, 0.2);
        earth.rotation.y = 3.9 + now * 0.02;
        straight.material.opacity = Math.min(0.85, Math.max(0, ((now % 58) - 33) / 2));
        sats.forEach((s) => (s.rotation.z = Math.sin(now * 0.2) * 0.1));
        names[0].position.copy(rock.position).add(V(0, 1.7, 0));
        // the eye rides beside the asteroid, close, looking past it at the Earth
        const out = rock.position.clone().normalize();
        // a longer lens, so that the Earth stands large behind the rock
        const lens = cam.aspect < 1 ? 50 : 42;
        if (cam.fov !== lens) (cam.fov = lens), cam.updateProjectionMatrix();
        cam.position.copy(rock.position).addScaledVector(out, 9).add(V(0, 2, 0)).add(V(out.z, 0, -out.x).multiplyScalar(2));
        cam.lookAt(rock.position.clone().multiplyScalar(0.8).add(V(0, -0.4, 0)));
      },
    };
  },
};
