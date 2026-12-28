// The neighbour planets and the Sun: Venus (surface and clouds), Mercury, Parker's close pass, four places on Mars and its moon Phobos.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, skyBody, airSky, mirror, materials, parts, glow, crease, corona } from "./kit.js";
import { tag, livingEarth, messenger, beam } from "./extras.js";

export const RED = { base: [152, 88, 52], spread: 32, stones: 700, pits: 40, regolith: 700, cracks: 10, seed: 41 };

// ground, stones and air of a place; o: { sky, fog: [colour, density], sun, sunLight: [colour, strength], fill: [sky, below, strength], maps, rocks, tint, mirror }
function place(ctx, o) {
  const { renderer, scene, phone, height } = ctx;
  const sun = o.sun.clone().normalize();
  if (o.sky) scene.add(o.sky);
  if (o.fog) scene.fog = new THREE.FogExp2(o.fog[0], o.fog[1]);
  scene.add(new THREE.HemisphereLight(...o.fill));
  const light = sunLight(scene, sun, o.sunLight[0], o.sunLight[1], phone);
  const half = o.half ?? 420;
  const maps = surfaceMaps(o.maps, half / 1.5, phone ? 512 : 1024);
  scene.add(ground(height, maps, o.tint, phone, half));
  const rock = surfaceMaps({ ...o.maps, stones: 250, pits: 10 }, 1, 512);
  const common = { color: o.rocks, maps: rock, sharp: o.sharp ?? true, jagged: o.jagged };
  scene.add(stones(height, { ...common, count: phone ? 900 : 1800, fine: !phone, near: 1.3, far: 30, small: 0.02, big: o.big ?? 0.16, seed: 4 }));
  scene.add(stones(height, { ...common, count: phone ? 150 : 300, near: 6, far: 90, small: 0.12, big: (o.big ?? 0.16) * 6, seed: 9 }));
  scene.add(stones(height, { ...common, count: phone ? 700 : 1500, near: 40, far: 210, spread: 0.9, small: 0.35, big: 2.8, seed: 15 })); // and on into the distance
  return { sun, light, done: () => mirror(renderer, scene, o.mirror?.[0] ?? 0x8a7a6a, o.mirror?.[1] ?? 0x3a2a1a, sun) };
}

// Perseverance: six cleated wheels on their rocker arms, the deck, the mast with its camera head, the arm with the drill, the dish, the
// power source at the back. It looks towards -z and can be driven.
export function rover(scene, height, x, z, turn = 0.8) {
  const g = new THREE.Group(), body = new THREE.Group(), m = materials(), p = parts(body);
  const paint = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.55, metalness: 0.25 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.45, metalness: 0.85 });
  p.box(1.55, 0.42, 2.0, paint, [0, 1.02, 0]);
  p.box(1.62, 0.07, 2.08, m.dark, [0, 1.26, 0]);
  p.box(1.4, 0.05, 1.5, m.foil, [0, 1.31, 0.2]);
  for (const s of [-0.5, 0, 0.5]) p.box(0.3, 0.12, 0.3, paint, [s, 1.37, 0.45]), p.cyl(0.05, 0.05, 0.14, m.gold, [s, 1.38, -0.05]);
  p.rod([0.55, 1.3, -0.75], [0.55, 2.3, -0.75], 0.065, paint);
  p.box(0.52, 0.27, 0.32, paint, [0.55, 2.43, -0.75]);
  p.cyl(0.11, 0.11, 0.08, m.dark, [0.55, 2.46, -0.94], [Math.PI / 2, 0, 0]);
  for (const s of [-0.19, 0.19]) p.cyl(0.05, 0.05, 0.08, m.dark, [0.55 + s, 2.38, -0.94], [Math.PI / 2, 0, 0]);
  p.cyl(0.3, 0.3, 0.05, m.gold, [-0.5, 1.56, 0.6], [0.5, 0, 0.2], 6);
  p.rod([-0.5, 1.3, 0.6], [-0.5, 1.54, 0.6], 0.03, m.metal);
  p.rod([-0.15, 1.3, 0.85], [-0.15, 1.95, 0.85], 0.02, m.metal);
  p.cyl(0.17, 0.17, 0.6, m.dark, [0, 1.22, 1.3], [1.15, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    p.box(0.02, 0.56, 0.12, m.metal, [Math.cos(a) * 0.22, 1.22 + Math.sin(a) * 0.09, 1.3 + Math.sin(a) * 0.2], [1.15, 0, a]);
  }
  p.rod([-0.6, 1.05, -1.0], [-0.95, 1.05, -1.6], 0.07, m.metal);
  p.rod([-0.95, 1.05, -1.6], [-0.3, 0.7, -1.95], 0.06, m.metal);
  p.cyl(0.19, 0.19, 0.2, paint, [-0.25, 0.64, -2.0], [Math.PI / 2, 0, 0]);
  p.cyl(0.04, 0.02, 0.3, m.dark, [-0.25, 0.42, -2.0]);
  for (const s of [-1, 1]) {
    p.rod([s * 0.8, 1.02, -0.15], [s * 1.08, 0.82, -1.15], 0.055, m.dark);
    p.rod([s * 0.8, 1.02, -0.15], [s * 1.08, 0.62, 0.6], 0.055, m.dark);
    p.rod([s * 1.08, 0.62, 0.6], [s * 1.08, 0.34, 1.15], 0.055, m.dark);
    p.rod([s * 1.08, 0.62, 0.6], [s * 1.08, 0.34, 0.02], 0.055, m.dark);
    p.rod([s * 1.08, 0.82, -1.15], [s * 1.08, 0.3, -1.15], 0.05, m.dark);
  }
  g.add(body);
  const wheels = [];
  for (const s of [-1, 1])
    for (const k of [-1.15, 0.02, 1.15]) {
      const wheel = new THREE.Group(), w = parts(wheel);
      w.cyl(0.27, 0.27, 0.34, rubber, [0, 0, 0], [0, 0, Math.PI / 2], 32);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832;
        w.box(0.35, 0.035, 0.05, m.metal, [0, Math.cos(a) * 0.28, Math.sin(a) * 0.28], [a, 0, 0]);
      }
      for (let i = 0; i < 6; i++) w.rod([s * 0.175, 0, 0], [s * 0.175, Math.cos(i * 1.047) * 0.22, Math.sin(i * 1.047) * 0.22], 0.018, m.dark);
      w.cyl(0.07, 0.07, 0.4, m.dark, [0, 0, 0], [0, 0, Math.PI / 2], 16);
      wheel.position.set(s * 1.16, 0.3, k);
      g.add(wheel);
      wheels.push(wheel);
    }
  g.position.set(x, height(x, z), z);
  g.rotation.y = turn;
  scene.add(g);
  return { g, wheels };
}

// Ingenuity: two rotors of 1.2 m turning against each other, a box with thin legs, a solar plate on top
function helicopter(scene, height, x, z) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(0.2, 0.17, 0.2, m.gold, [0, 0.3, 0]);
  p.cyl(0.035, 0.035, 0.03, m.dark, [0, 0.21, -0.07]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p.rod([a * 0.08, 0.24, b * 0.08], [a * 0.36, 0.02, b * 0.36], 0.012, m.dark);
    p.add(new THREE.SphereGeometry(0.025, 10, 8), m.metal, [a * 0.36, 0.02, b * 0.36]);
  }
  p.rod([0, 0.38, 0], [0, 0.82, 0], 0.018, m.metal);
  const carbon = new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.35, metalness: 0.6 });
  const blades = [0.55, 0.68].map((y) => {
    const blade = new THREE.Group(), b = parts(blade);
    for (const s of [-1, 1]) b.box(0.56, 0.006, 0.1, carbon, [s * 0.32, 0, 0], [s * 0.18, 0, 0]);
    b.cyl(0.04, 0.04, 0.05, m.metal);
    blade.position.y = y;
    g.add(blade);
    return blade;
  });
  p.box(0.34, 0.012, 0.24, m.panel, [0, 0.85, 0]);
  g.position.set(x, height(x, z), z);
  scene.add(g);
  return { g, spin: (dt, fast = 1) => blades.forEach((b, i) => (b.rotation.y += dt * fast * (i ? -23 : 23))) };
}

// ---- Venus
// the flat, broken plates of basalt that fill the Venera pictures: thin, many-cornered, lying close with dark gaps between them
function slabs(scene, height, phone) {
  const random = rand(131), lie = height.surface ?? height;
  const maps = surfaceMaps({ base: [128, 96, 60], spread: 30, stones: 160, pits: 30, cracks: 30, seed: 83 }, 1, 512);
  maps.map.repeat.set(0.7, 0.7);
  maps.normalMap.repeat.set(0.7, 0.7);
  const material = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, color: 0xffffff, roughness: 0.86 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let k = 0; k < 4; k++) {
    const outline = new THREE.Shape(), corners = 6 + k;
    for (let i = 0; i < corners; i++) {
      const a = (i / corners) * 6.2832, r = 0.7 + random() * 0.45;
      outline[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const shape = new THREE.ExtrudeGeometry(outline, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 });
    shape.rotateX(-Math.PI / 2);
    const count = phone ? 60 : 130, mesh = new THREE.InstancedMesh(shape, material, count);
    let placed = 0;
    for (let i = 0; i < count; i++) {
      const a = random() * 6.2832, d = 1.6 + random() ** 1.4 * 24, x = Math.cos(a) * d, z = Math.sin(a) * d - 3;
      if (Math.hypot(x - 1.5, z + 7) < 2.6) continue; // the probe stands there
      const s = 0.18 + random() ** 2 * 0.75;
      q.setFromEuler(e.set((random() - 0.5) * 0.12, random() * 6.3, (random() - 0.5) * 0.12));
      m.compose(V(x, Math.min(lie(x, z), lie(x + s, z), lie(x - s, z), lie(x, z + s), lie(x, z - s)) - 0.1 + random() * 0.05, z), q, V(s, 0.55 + random() * 0.5, s * (0.7 + random() * 0.5)));
      mesh.setMatrixAt(placed, m);
      mesh.setColorAt(placed++, c.setScalar(0.75 + random() * 0.5));
    }
    mesh.count = placed;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
}

export const venera = {
  place: { de: "Nahe Phoebe Regio", en: "Near Phoebe Regio" },
  id: "venera", gravity: 8.87, speed: 2, reach: 40, blocks: [[1.5, -7, 1.7]], pitch: -0.14, look: V(0, 0.8, -7),
  spots: [[0.8, -4.2, 2.8], [-7, -5, 3.5], [7, -9, 4]],
  shots: [{ x: 0.6, z: -0.6, yaw: -0.06, pitch: -0.1 }],
  height: heightOf({ seed: 51, rough: 0.35, bumps: 25, hills: 7, radius: 6052000 }),
  text: {
    de: { title: "Venus: Venera 13", landing: "Abstieg durch Wolken aus Schwefelsäure.", note: "457 °C und 89-facher Luftdruck. Ein Mensch würde das nicht überleben.", jumped: "Nur ein halber Meter: die Venus zieht fast wie die Erde.",
      spots: [["Venera 13", "Sie hielt 127 Minuten durch und sandte Farbbilder von genau solchem Boden."], ["Heiß wie ein Backofen", "Blei und Zinn würden hier schmelzen. Schuld ist der Treibhauseffekt."], ["Flache Platten", "Der Boden besteht aus flachen Basaltplatten. Das Licht ist orange gefiltert."]] },
    en: { title: "Venus: Venera 13", landing: "Down through clouds of sulphuric acid.", note: "457 °C and 89 times our air pressure. A person would not survive this.", jumped: "Only half a metre: Venus pulls almost like the Earth.",
      spots: [["Venera 13", "It lasted 127 minutes and sent colour pictures of ground just like this."], ["Hot as an oven", "Lead and tin would melt here. The greenhouse effect is to blame."], ["Flat slabs", "The ground is flat slabs of basalt. The light is filtered orange."]] },
  },
  build(ctx) {
    const sun = V(0.2, 0.9, -0.3).normalize();
    const a = place(ctx, {
      sun, sky: airSky({ low: 0x8a4a10, mid: 0xc07820, top: 0x9a6016, halo: 0x40300a, sun, tight: 6, clouds: 0.25 }), fog: [0x9a5a16, 0.017],
      fill: [0xffc070, 0x6a3a10, 1.9], sunLight: [0xffb860, 0.8], maps: { base: [112, 82, 48], spread: 26, stones: 700, pits: 0, cracks: 45, seed: 81 }, rocks: 0x7a5a36, sharp: true, big: 0.2, mirror: [0xc07820, 0x503010],
    });
    const { scene, height, lang } = ctx;
    const probe = venera13(height, 1.5, -7);
    scene.add(probe);
    const word = lang === "de";
    // lead melts at 327 degrees: a block of it would lie here as a puddle
    const lead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 24), new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 1, roughness: 0.12 }));
    lead.scale.set(1.2, 0.09, 0.9);
    lead.position.set(-3, height(-3, -5) + 0.04, -5);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.3), lead.material);
    rest.position.set(-3.1, height(-3, -5) + 0.1, -5);
    rest.rotation.set(0.1, 0.5, 0.18);
    scene.add(lead, rest);
    tag(scene, word ? "Blei: hier geschmolzen" : "Lead: melted here", V(-3, height(-3, -5) + 0.85, -5), 0.36);
    const heat = tag(scene, "457 °C", V(4.2, height(4.2, -6) + 2.4, -6), 0.55);
    // close to it the board would hang cut off over the picture: it fades as one comes up to it
    const eye = V(0, 0, 0);
    heat.onBeforeRender = (r, sc, cam) => (heat.material.opacity = THREE.MathUtils.smoothstep(cam.getWorldPosition(eye).distanceTo(heat.position), 3.4, 5));
    slabs(scene, height, ctx.phone);
    // sparks of hot air rising from the slabs
    const random = rand(5), n = ctx.phone ? 160 : 320, at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) at.set([(random() - 0.5) * 30, random() * 3, -random() * 24 + 4], i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    const embers = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffb04a, map: glow(1, [[0, "rgba(255,255,255,1)"], [0.4, "rgba(255,210,150,0.7)"], [1, "rgba(255,160,80,0)"]]).material.map, size: 0.05, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
    embers.frustumCulled = false;
    scene.add(embers);
    a.done();
    return {
      heat: 0.13, // (enough to tremble, the signs stay readable)
      bloom: [0.55, 0.6, 0.75],
      update(dt, now) {
        for (let i = 0; i < n; i++) {
          at[i * 3 + 1] += dt * (0.25 + (i % 7) * 0.07);
          at[i * 3] += Math.sin(now * 2 + i) * dt * 0.12;
          if (at[i * 3 + 1] > 3.2) at[i * 3 + 1] = 0.02;
        }
        geometry.attributes.position.needsUpdate = true;
        heat.material.opacity = 0.8 + 0.2 * Math.sin(now * 3);
      },
    };
  },
};

// plates, rivets and scorch marks, painted once
function plates(base, scorch, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d"), random = rand(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${random() < 0.5 ? "20,12,4" : "255,240,210"},${random() * 0.07})`;
    g.fillRect(random() * 512, random() * 512, 1 + random() * 26, 1 + random() * 3);
  }
  for (let i = 0; i < 70; i++) {
    const x = random() * 512, y = random() * 512, r = 6 + random() * 50;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${scorch},${0.25 + random() * 0.3})`);
    grad.addColorStop(1, `rgba(${scorch},0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = "rgba(30,20,10,0.7)";
  g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    g.beginPath(), g.moveTo(i, 0), g.lineTo(i, 512), g.stroke();
    g.beginPath(), g.moveTo(0, i * 2), g.lineTo(512, i * 2), g.stroke();
    for (let y = 8; y < 512; y += 22) {
      g.fillStyle = "rgba(40,28,14,0.85)";
      g.beginPath(), g.arc(i + 7, y, 2.6, 0, 6.3), g.fill();
      g.fillStyle = "rgba(255,240,200,0.5)";
      g.beginPath(), g.arc(i + 6.2, y - 0.8, 1.1, 0, 6.3), g.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

// Venera 13: the crush ring it landed on, the pressure ball in its insulation, the braking disc with its slots, the spiral aerial, the camera
// windows with their dropped covers, the colour chart, and the arm that tested the ground
function venera13(height, x, z) {
  const g = new THREE.Group(), p = parts(g);
  const metal = (map, rough, metalness = 0.85) => new THREE.MeshStandardMaterial({ map, metalness, roughness: rough });
  const titanium = metal(plates("#8d857a", "70,35,10", 3), 0.42);
  const cloth = metal(plates("#d8cbb0", "150,90,30", 9), 0.7, 0.15);
  const dark = metal(plates("#4a4038", "20,8,0", 14), 0.55);
  const copper = metal(plates("#a8683a", "60,20,0", 21), 0.35, 0.95);
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.9, roughness: 0.06 });
  p.add(new THREE.TorusGeometry(0.88, 0.25, 24, 96), titanium, [0, 0.27, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    p.add(new THREE.TorusGeometry(0.262, 0.018, 8, 32), dark, [Math.cos(a) * 0.88, 0.27, Math.sin(a) * 0.88], [0, -a, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    p.rod([Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8], [Math.cos(a + 0.4) * 0.4, 0.95, Math.sin(a + 0.4) * 0.4], 0.035, titanium);
    p.rod([Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8], [Math.cos(a - 0.4) * 0.4, 0.95, Math.sin(a - 0.4) * 0.4], 0.035, titanium);
  }
  p.add(new THREE.SphereGeometry(0.64, 96, 64), cloth, [0, 1.3, 0]);
  p.add(new THREE.TorusGeometry(0.645, 0.022, 10, 96), dark, [0, 1.3, 0], [Math.PI / 2, 0, 0]);
  p.cyl(0.66, 0.6, 0.09, titanium, [0, 1.04, 0], [0, 0, 0], 48);
  // camera windows and lamps
  for (const a of [0.35, 1.25]) {
    const c = Math.cos(a), sn = Math.sin(a);
    p.cyl(0.13, 0.15, 0.16, dark, [c * 0.62, 1.22, sn * 0.62], [Math.PI / 2, 0, a - Math.PI / 2], 24);
    p.cyl(0.085, 0.085, 0.02, glass, [c * 0.71, 1.22, sn * 0.71], [Math.PI / 2, 0, a - Math.PI / 2], 24);
  }
  const disc = new THREE.Shape().absarc(0, 0, 1.08, 0, 6.2832, false);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832, hole = new THREE.Path().absarc(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.09, 0, 6.2832, true);
    disc.holes.push(hole);
  }
  p.add(new THREE.ExtrudeGeometry(disc, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, curveSegments: 64 }), titanium, [0, 1.9, 0], [-Math.PI / 2, 0, 0]);
  p.cyl(0.33, 0.36, 0.55, copper, [0, 2.22, 0], [0, 0, 0], 48);
  for (const y of [2.02, 2.22, 2.42]) p.add(new THREE.TorusGeometry(0.35, 0.02, 8, 64), dark, [0, y, 0], [Math.PI / 2, 0, 0]);
  const spiral = new THREE.CatmullRomCurve3(Array.from({ length: 121 }, (_, i) => V(Math.cos(i * 0.26) * 0.3, 2.5 + i * 0.0038, Math.sin(i * 0.26) * 0.3)));
  p.add(new THREE.TubeGeometry(spiral, 600, 0.018, 8), copper);
  p.rod([0, 2.48, 0], [0, 2.98, 0], 0.025, titanium);
  // pipes around the ball
  for (const a of [2.4, 3.6, 4.9]) {
    const c = Math.cos(a), sn = Math.sin(a);
    p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(c * 0.6, 1.0, sn * 0.6), V(c * 0.85, 1.35, sn * 0.85), V(c * 0.55, 1.88, sn * 0.55)]), 32, 0.028, 10), dark);
  }
  // the arm that pressed into the soil, and the drill
  p.rod([0.7, 0.45, 0.5], [2.05, 0.09, 1.0], 0.045, titanium);
  p.cyl(0.11, 0.02, 0.2, copper, [2.08, 0.1, 1.01]);
  p.rod([-0.75, 0.6, 0.45], [-1.05, 0.02, 0.75], 0.06, dark);
  // the two camera covers it threw off, and the colour chart it photographed
  p.cyl(0.14, 0.14, 0.05, cloth, [0.5, 0.05, 1.7], [0.12, 0.3, 0.1], 32);
  p.cyl(0.14, 0.14, 0.05, cloth, [-1.3, 0.05, 1.3], [-0.18, 1.1, 0.06], 32);
  ["#d8d4cc", "#c03028", "#d8a018", "#2a8038", "#2048a0", "#18181c"].forEach((c, i) =>
    p.box(0.11, 0.02, 0.2, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), [1.25 + i * 0.115, 0.14, 0.42], [0.35, 0, 0]));
  g.position.set(x, height(x, z) - 0.04, z);
  g.rotation.y = -0.5;
  return g;
}

// brushed metal plate, drawn once across the whole part so that nothing repeats: a deck of chequer plate, or panels with seams and rivets
function plateMetal(kind, seed, phone) {
  const w = phone ? 1024 : 2048, h = kind === "deck" ? w : w / 8, random = rand(seed);
  const [colour, gloss, relief] = [0, 1, 2].map(() => Object.assign(document.createElement("canvas"), { width: w, height: h }));
  const c = colour.getContext("2d"), g = gloss.getContext("2d"), r = relief.getContext("2d");
  c.fillStyle = kind === "deck" ? "#8d959e" : "#b4bcc4";
  c.fillRect(0, 0, w, h);
  g.fillStyle = "#606060"; // the roughness: dark is mirror-like
  g.fillRect(0, 0, w, h);
  r.fillStyle = "#808080";
  r.fillRect(0, 0, w, h);
  // the brushing: thousands of fine strokes, all one way
  for (let k = 0; k < w * (kind === "deck" ? 9 : 2); k++) {
    const x = random() * w, y = random() * h, long = 6 + random() * w * 0.04, light = random() < 0.5;
    c.fillStyle = light ? "rgba(255,255,255,0.07)" : "rgba(10,14,20,0.08)";
    g.fillStyle = light ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.12)";
    c.fillRect(x, y, long, 1), g.fillRect(x, y, long, 1);
  }
  // heat tints and dull patches, so the sheet does not look printed
  for (let k = 0; k < 46; k++) {
    const x = random() * w, y = random() * h, size = w * (0.02 + random() * 0.09);
    for (const [ctx2d, tone] of [[c, ["rgba(70,90,140,0.16)", "rgba(150,110,60,0.14)", "rgba(20,22,26,0.18)"][k % 3]], [g, "rgba(255,255,255,0.16)"]]) {
      const soft = ctx2d.createRadialGradient(x, y, 0, x, y, size);
      soft.addColorStop(0, tone);
      soft.addColorStop(1, "rgba(0,0,0,0)");
      ctx2d.fillStyle = soft;
      ctx2d.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }
  const seam = (x0, y0, x1, y1) => {
    for (const [ctx2d, style, wide] of [[c, "rgba(8,10,14,0.85)", w / 340], [r, "#202020", w / 340], [g, "#d0d0d0", w / 340]]) {
      ctx2d.strokeStyle = style;
      ctx2d.lineWidth = wide;
      ctx2d.beginPath(), ctx2d.moveTo(x0, y0), ctx2d.lineTo(x1, y1), ctx2d.stroke();
    }
  };
  const rivet = (x, y, size) => {
    for (const [ctx2d, inner, outer] of [[c, "#eef2f6", "#3c434c"], [r, "#ffffff", "#808080"], [g, "#202020", "#707070"]]) {
      const round = ctx2d.createRadialGradient(x - size * 0.3, y - size * 0.3, 0, x, y, size);
      round.addColorStop(0, inner);
      round.addColorStop(1, outer);
      ctx2d.fillStyle = round;
      ctx2d.beginPath(), ctx2d.arc(x, y, size, 0, 6.2832), ctx2d.fill();
    }
  };
  if (kind === "deck") {
    const cell = w / 36;
    for (let i = 0; i < 36; i++)
      for (let j = 0; j < 36; j++) {
        const x = (i + 0.5) * cell, y = (j + 0.5) * cell, turn = (i + j) % 2 ? 0.7854 : -0.7854;
        for (const [ctx2d, style, shift] of [[r, "#303030", 0.07], [r, "#f8f8f8", 0], [c, "rgba(8,10,14,0.5)", 0.09], [c, "rgba(232,238,244,0.62)", 0], [g, "rgba(0,0,0,0.45)", 0]]) {
          ctx2d.fillStyle = style;
          ctx2d.beginPath(), ctx2d.ellipse(x + shift * cell, y + shift * cell, cell * 0.36, cell * 0.085, turn, 0, 6.2832), ctx2d.fill();
        }
      }
    for (const at of [w / 3, (w * 2) / 3]) seam(at, 0, at, h);
    const ring = (k) => [w / 2 + Math.cos((k + 0.5) * 0.7854) * w * 0.44, h / 2 + Math.sin((k + 0.5) * 0.7854) * h * 0.44];
    for (let k = 0; k < 8; k++) {
      const [x0, y0] = ring(k), [x1, y1] = ring(k + 1);
      seam(x0, y0, x1, y1);
      for (let n = 0; n < 7; n++) rivet(x0 + ((x1 - x0) * (n + 0.5)) / 7 * 1 + (w / 2 - x0) * 0.05, y0 + ((y1 - y0) * (n + 0.5)) / 7 + (h / 2 - y0) * 0.05, w / 240);
    }
  } else {
    for (let k = 0; k < 8; k++) {
      const x = (k / 8) * w;
      seam(x, 0, x, h);
      for (const off of [w / 170, -w / 170]) for (let n = 0; n < 4; n++) rivet((x + off + w) % w, ((n + 0.5) / 4) * h, w / 420);
    }
    seam(0, h * 0.08, w, h * 0.08), seam(0, h * 0.92, w, h * 0.92);
  }
  const map = new THREE.CanvasTexture(colour), roughnessMap = new THREE.CanvasTexture(gloss), bumpMap = new THREE.CanvasTexture(relief);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = roughnessMap.anisotropy = bumpMap.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughnessMap, bumpMap, bumpScale: 2.4, roughness: 0.95, metalness: 0.9 });
}

function agedMetal(base, seed, shine, phone) {
  const n = phone ? 256 : 512, random = rand(seed);
  const colour = document.createElement("canvas"), gloss = document.createElement("canvas");
  colour.width = colour.height = gloss.width = gloss.height = n;
  const c = colour.getContext("2d"), g = gloss.getContext("2d"), image = c.createImageData(n, n), rough = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, brush = noise(u * 6, v * 190) - 0.5, cloud = noise(u * 5 + seed, v * 5) * 0.65 + noise(u * 17, v * 17 + seed) * 0.35;
      const stain = smooth(cloud, 0.5, 0.78), tone = 1 + brush * 0.22 - stain * 0.34, i = (y * n + x) * 4, r = 255 * (shine + stain * 0.4 + brush * 0.18);
      image.data.set([base[0] * tone, base[1] * tone * (1 - stain * 0.05), base[2] * tone * (1 - stain * 0.12), 255], i);
      rough.data.set([r, r, r, 255], i);
    }
  c.putImageData(image, 0, 0);
  g.putImageData(rough, 0, 0);
  for (let k = 0; k < n / 2; k++) {
    const x = random() * n, y = random() * n, long = 4 + random() ** 3 * n * 0.25, lean = (random() - 0.5) * 0.5;
    c.strokeStyle = random() < 0.6 ? "rgba(255,255,255,0.28)" : "rgba(30,22,14,0.3)";
    c.lineWidth = random() * 1.2;
    c.beginPath(), c.moveTo(x, y), c.lineTo(x + long, y + long * lean), c.stroke();
  }
  const map = new THREE.CanvasTexture(colour), roughnessMap = new THREE.CanvasTexture(gloss);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = roughnessMap.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughnessMap, bumpMap: map, bumpScale: 0.35, roughness: 1, metalness: 1 });
}

export const venusclouds = {
  id: "venusclouds", watch: true, period: 40, exposure: 1.0,
  text: {
    de: { title: "Ballonfahrt in den Venuswolken", story: [[0, "55 km über dem Boden", "Hier oben ist der Luftdruck etwa halb so groß wie auf der Erde, und es ist um die 25 °C warm."], [11, "Schöne, giftige Wolken", "Die Wolken bestehen aus Schwefelsäure. Ohne Schutzanzug ginge es trotzdem nicht."], [21, "Mit dem Sturm", "Der Wind trägt einen Ballon in wenigen Tagen einmal um den Planeten."], [31, "Schon einmal geschehen", "1985 schwebten zwei sowjetische Vega-Ballons in dieser Höhe."]] },
    en: { title: "Balloon ride in the clouds of Venus", story: [[0, "55 km above the ground", "Up here the pressure is about half that on the Earth, and it is around 25 °C."], [11, "Beautiful, poisonous clouds", "The clouds are sulphuric acid. You would still need a suit."], [21, "With the storm", "The wind carries a balloon once round the planet in a few days."], [31, "It has happened", "In 1985 two Soviet Vega balloons floated at this height."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx;
    const sun = V(-0.35, 0.3, -0.9).normalize();
    scene.add(airSky({ low: 0xc89450, mid: 0xdcae68, top: 0x70542e, halo: 0xfff0c0, sun, tight: 12, disc: 0.008, clouds: 0.5 }));
    scene.add(new THREE.HemisphereLight(0xfff0d0, 0xa07030, 1.5));
    sunLight(scene, sun, 0xffe8b8, 2, phone, 14);
    // banks of cloud below and around: pictures of torn, uneven vapour, three layers that drift at different speeds
    const random = rand(12);
    const vapour = (seed) => {
      const n = phone ? 384 : 512, puff = document.createElement("canvas");
      puff.width = puff.height = n;
      const g2 = puff.getContext("2d"), image = g2.createImageData(n, n);
      // noise at many sizes, each laid at its own angle so that no grid shows
      const billow = (u, v) => {
        let f = 0, a = 0.5, x = u * 4 + seed, y = v * 4 + seed * 1.7;
        for (let k = 0; k < 6; k++) {
          f += a * noise(x, y);
          [x, y] = [x * 1.62 - y * 1.18 + 3.1, x * 1.18 + y * 1.62 + 1.7];
          a *= 0.52;
        }
        return f;
      };
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = x / n, v = y / n;
          const wu = u + (billow(u + 2.3, v) - 0.5) * 0.35, wv = v + (billow(u, v + 5.1) - 0.5) * 0.35;
          const f = billow(wu, wv), d = Math.hypot((wu - 0.5) * 2, (wv - 0.5) * 2.3);
          const alpha = smooth(f * 1.75 - d * 0.95 - 0.12, 0, 0.62) * (1 - smooth(Math.hypot((u - 0.5) * 2, (v - 0.5) * 2), 0.7, 1));
          // lit from above: bright where the cloud thins towards the light, shaded underneath
          const lit = smooth(0.5 + (f - billow(wu - 0.02, wv - 0.05)) * 3.2 + (0.5 - v) * 0.9, 0.05, 0.95);
          image.data.set([176 + 79 * lit, 124 + 119 * lit, 72 + 140 * lit, alpha * 225], (y * n + x) * 4);
        }
      g2.putImageData(image, 0, 0);
      const map = new THREE.CanvasTexture(puff);
      map.colorSpace = THREE.SRGBColorSpace;
      return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false });
    };
    const kinds = [vapour(1), vapour(7), vapour(13), vapour(29)];
    const layers = [[-150, phone ? 70 : 100, 210, 1.2], [-92, phone ? 120 : 190, 105, 2.6], [-58, 50, 44, 5]].map(([y, count, size, speed]) => {
      const list = [];
      for (let i = 0; i < count; i++) {
        const s = new THREE.Sprite(kinds[i % 4]);
        s.position.set((random() - 0.5) * 900, y + random() * 11, (random() - 0.5) * 900);
        s.scale.set(size * (0.7 + random()), size * (0.3 + random() * 0.35), 1);
        scene.add(s);
        list.push(s);
      }
      return { list, speed };
    });
    const floor = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }",
      fragmentShader: `
        uniform float uTime; varying vec3 vP;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
        void main() {
          vec2 p = vP.xz / 95.0 + vec2(uTime * 0.012, 0.0);
          vec2 warp = vec2(fbm(p * 1.3 + 3.0), fbm(p * 1.3 + 9.0));
          float h = fbm(p + warp * 1.4), east = fbm(p + warp * 1.4 + vec2(-0.05, -0.12));
          vec3 col = mix(vec3(0.50, 0.30, 0.11), vec3(0.93, 0.76, 0.46), smoothstep(0.3, 0.68, h));
          col += vec3(1.0, 0.9, 0.66) * clamp((h - east) * 2.4, -0.25, 0.4);
          float far = smoothstep(250.0, 1100.0, length(vP.xz));
          gl_FragColor = vec4(mix(col, vec3(0.72, 0.52, 0.24), far), 1.0 - far * far);
          #include <colorspace_fragment>
        }`,
    });
    const sea = new THREE.Mesh(new THREE.CircleGeometry(1200, 64).rotateX(-Math.PI / 2), floor);
    sea.position.y = -175;
    sea.renderOrder = -1;
    scene.add(sea);
    // our balloon overhead: the envelope in its gores, the net, the load ring, the gondola with rail, floor grating and instruments
    const own = new THREE.Group(), m = materials(), p = parts(own);
    m.metal = agedMetal([176, 180, 186], 61, 0.3, phone);
    m.gold = agedMetal([196, 150, 78], 67, 0.26, phone);
    m.dark = agedMetal([74, 70, 66], 71, 0.45, phone);
    // the envelope: coated fabric with fine weave and long soft creases
    const cloth = document.createElement("canvas");
    cloth.width = cloth.height = 512;
    const cg = cloth.getContext("2d"), thread = rand(19);
    cg.fillStyle = "#808080";
    cg.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = thread() * 512, y = thread() * 512, long = 20 + thread() * 170, lean = (thread() - 0.5) * 70, wide = 2 + thread() * 11;
      for (const [off, tone] of [[0, "rgba(255,255,255,0.17)"], [wide * 0.8, "rgba(0,0,0,0.17)"]]) {
        cg.strokeStyle = tone;
        cg.lineWidth = wide;
        cg.lineCap = "round";
        cg.beginPath(), cg.moveTo(x + off, y), cg.quadraticCurveTo(x + off + lean * 0.7, y + long * 0.5, x + off + lean * 0.2, y + long), cg.stroke();
      }
    }
    for (let i = 0; i < 512; i += 4) {
      cg.fillStyle = "rgba(0,0,0,0.09)";
      cg.fillRect(i, 0, 1, 512), cg.fillRect(0, i, 512, 1);
    }
    const folds = new THREE.CanvasTexture(cloth);
    folds.wrapS = folds.wrapT = THREE.RepeatWrapping;
    folds.anisotropy = 8;
    const skin = [0xf4efe2, 0xd9dee8].map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.75, clearcoat: 0.7, clearcoatRoughness: 0.18, bumpMap: folds, bumpScale: 1.1, emissive: 0x2a2418 }));
    const top = V(0, 11.2, -6), GORES = 20, R = 4.3, H = 3.5;
    // a point of the skin: round (a), from crown (0) to foot (1); each gore bellies out between its two tapes
    const skinAt = (a, t, belly) => {
      const th = 0.07 + t * (Math.PI - 0.2), r = R * Math.sin(th) * (1 + belly);
      return V(top.x + Math.sin(a) * r, top.y + H * Math.cos(th) * (1 + belly * 0.3), top.z + Math.cos(a) * r);
    };
    for (let g = 0; g < GORES; g++) {
      const gore = new THREE.PlaneGeometry(1, 1, 10, 48), at = gore.attributes.position;
      for (let i = 0; i < at.count; i++) {
        const u = at.getX(i) + 0.5, t = 0.5 - at.getY(i), at_ = skinAt(((g + u) / GORES) * 6.2832, t, Math.sin(u * Math.PI) * 0.085);
        at.setXYZ(i, at_.x, at_.y, at_.z);
      }
      gore.computeVertexNormals();
      p.add(gore, skin[g % 2]);
      const tape = Array.from({ length: 30 }, (_, k) => skinAt((g / GORES) * 6.2832, k / 29, 0.004));
      p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tape), 60, 0.022, 6), m.gold);
      // a line from the foot of every tape down to the load ring
      const foot = tape[tape.length - 1], a = (g / GORES) * 6.2832;
      p.rod([foot.x, foot.y, foot.z], [Math.sin(a) * 0.55, 4.6, -4.2 + Math.cos(a) * 0.55], 0.011, m.metal);
    }
    // the fittings at crown and foot, where the tapes come together
    for (const t of [0, 1]) {
      const end = skinAt(0, t, 0).y;
      p.cyl(0.42, 0.34, 0.22, m.metal, [top.x, end + (t ? -0.06 : 0.06), top.z], [0, 0, 0], 40);
    }
    p.add(new THREE.TorusGeometry(0.55, 0.05, 12, 48), m.metal, [0, 4.6, -4.2], [Math.PI / 2, 0, 0]);
    const corners = Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * 0.7854) * 1.75, Math.sin((i + 0.5) * 0.7854) * 1.75]);
    // a closed, clean gondola: a plated deck, a low wall of panels, eight posts, one rail, four ropes up to the load ring
    const hull = plateMetal("hull", 41, phone), deck = plateMetal("deck", 43, phone), rail = new THREE.MeshStandardMaterial({ color: 0xdfe5ec, roughness: 0.2, metalness: 1 });
    hull.side = THREE.DoubleSide;
    p.add(new THREE.CircleGeometry(1.75, 8, Math.PI / 8), deck, [0, 0, 0], [-Math.PI / 2, 0, 0]);
    p.add(new THREE.CylinderGeometry(1.75, 1.55, 0.56, 8, 1, true, Math.PI / 8), hull, [0, 0.26, 0]);
    for (const [y, r, tube] of [[0.54, 1.75, 0.035], [1.0, 1.75, 0.055], [-0.02, 1.57, 0.06]]) p.add(new THREE.TorusGeometry(r, tube, 12, 8), y > 0.9 ? rail : m.metal, [0, y, 0], [Math.PI / 2, 0, Math.PI / 8]);
    corners.forEach(([x, z], i) => {
      p.rod([x, 0.5, z], [x, 1.0, z], 0.036, rail);
      p.add(new THREE.SphereGeometry(0.062, 16, 12), m.gold, [x, 1.0, z]);
      if (i % 2 === 0) p.rod([x, 1.0, z], [x * 0.31, 4.6, -4.2 + z * 0.31], 0.016, m.dark);
    });
    // instruments on the rail: a wind gauge that turns, a thermometer boom, an aerial, a camera
    const gauge = new THREE.Group(), gp = parts(gauge);
    for (const a of [0, 2.09, 4.19]) {
      gp.rod([0, 0, 0], [Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26], 0.008, m.metal);
      gp.add(new THREE.SphereGeometry(0.06, 16, 8, 0, Math.PI), m.white, [Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29], [0, -a, 0]);
    }
    gauge.position.set(-1.62, 1.45, -0.67);
    own.add(gauge);
    p.rod([-1.62, 0.98, -0.67], [-1.62, 1.45, -0.67], 0.015, m.metal);
    p.rod([1.62, 0.98, -0.67], [2.5, 1.35, -1.2], 0.018, m.metal);
    p.cyl(0.035, 0.035, 0.22, m.white, [2.5, 1.36, -1.2], [0, 0, 1.2]);
    p.rod([0.67, 0.98, -1.62], [0.67, 2.0, -1.62], 0.01, m.metal);
    for (const y of [1.6, 1.8, 2.0]) p.rod([0.45, y, -1.62], [0.89, y, -1.62], 0.007, m.metal);
    p.box(0.32, 0.2, 0.22, m.metal, [-0.55, 1.1, -1.62]);
    p.cyl(0.08, 0.09, 0.16, m.dark, [-0.55, 1.1, -1.8], [Math.PI / 2, 0, 0]);
    scene.add(own);
    // the other balloon, far off: the Vega balloons of 1985 were 3.4 m across, with their instruments on a long line
    const vega = new THREE.Group(), vp = parts(vega);
    vp.add(new THREE.SphereGeometry(1.7, 48, 32), skin[0], [0, 0, 0]);
    vp.rod([0, -1.7, 0], [0, -8, 0], 0.03, m.dark);
    vp.box(0.5, 1.1, 0.5, m.metal, [0, -8.5, 0]);
    vega.position.set(-24, 4, -52);
    scene.add(vega);
    const word = ctx.lang === "de";
    const label = tag(scene, word ? "Vega-Ballon (1985)" : "Vega balloon (1985)", V(-24, 7.5, -52), 2.2);
    tag(scene, word ? "Höhe 55 km" : "Altitude 55 km", V(3.4, 2.6, -6), 0.42);
    mirror(renderer, scene, 0xc8a060, 0xf0d8a0, sun);
    return {
      bloom: [0.5, 0.7, 0.82],
      watch(now, cam) {
        const bob = Math.sin(now * 0.5) * 0.25;
        own.position.y = bob;
        floor.uniforms.uTime.value = now;
        gauge.rotation.y = now * 5;
        vega.position.x = -24 + Math.sin(now * 0.08) * 5;
        label.position.x = vega.position.x;
        for (const layer of layers) for (const s of layer.list) {
          s.position.x += layer.speed * 0.016;
          if (s.position.x > 450) s.position.x -= 900;
        }
        cam.position.set(0, 1.75 + bob, 1.45);
        const look = Math.sin(now * 0.09);
        // early on one tips the head back and looks up at the balloon that carries us
        const at_ = now % 40, up = smooth(at_, 3, 7) * (1 - smooth(at_, 12, 16));
        cam.rotation.set(0.08 + Math.sin(now * 0.11) * 0.14 * (1 - up) + up * 0.82, look * 0.42 * (1 - up), Math.sin(now * 0.5) * 0.012);
      },
    };
  },
};

// ---- Mercury
// the Sun as the eye would see it through a dark glass: darker towards its edge, grained, with spots; long rays round it
function sunFace(sun, degrees, far = 900) {
  const g = new THREE.Group(), r = far * Math.tan((degrees * Math.PI) / 360);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const d = c.getContext("2d"), random = rand(77);
  const limb = d.createRadialGradient(256, 256, 0, 256, 256, 250);
  limb.addColorStop(0, "#fffdf4");
  limb.addColorStop(0.6, "#fff0c4");
  limb.addColorStop(0.9, "#ffc868");
  limb.addColorStop(1, "#ff9a30");
  d.fillStyle = limb;
  d.beginPath(), d.arc(256, 256, 250, 0, 6.2832), d.fill();
  d.save(), d.clip();
  for (let i = 0; i < 5200; i++) {
    d.fillStyle = random() < 0.5 ? "rgba(255,255,255,0.16)" : "rgba(216,128,30,0.13)";
    d.beginPath(), d.arc(random() * 512, random() * 512, 1.5 + random() * 4, 0, 6.3), d.fill();
  }
  for (const [x, y, size] of [[170, 190, 24], [208, 214, 11], [330, 300, 17], [352, 282, 7], [250, 380, 9]]) {
    d.fillStyle = "rgba(150,70,10,0.6)";
    d.beginPath(), d.ellipse(x, y, size, size * 0.8, 0.5, 0, 6.3), d.fill();
    d.fillStyle = "rgba(40,14,0,0.92)";
    d.beginPath(), d.ellipse(x, y, size * 0.5, size * 0.4, 0.5, 0, 6.3), d.fill();
  }
  d.restore();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 1.024, 96), new THREE.MeshBasicMaterial({ map, transparent: true, color: new THREE.Color(1.25, 1.2, 1.1), fog: false }));
  disc.lookAt(sun.clone().negate());
  const halo = glow(r * 9, [[0, "rgba(255,240,200,0)"], [0.1, "rgba(255,240,200,0)"], [0.12, "rgba(255,215,140,0.75)"], [0.3, "rgba(255,170,80,0.14)"], [1, "rgba(255,150,60,0)"]]);
  g.add(halo, disc);
  for (let i = 0; i < 12; i++) {
    const ray = glow(1, [[0, "rgba(255,232,190,0.55)"], [1, "rgba(0,0,0,0)"]]);
    ray.material.rotation = (i / 12) * 6.2832 + random() * 0.2;
    ray.scale.set(r * (9 + random() * 12), r * 0.22, 1);
    g.add(ray);
  }
  g.position.copy(sun).multiplyScalar(far);
  return g;
}

// water ice where no Sun ever falls: a pale sheet on the crater floor with broken blocks standing out of it, shining blue in the shade
function polarIce(scene, height, cx, cz, phone) {
  const random = rand(95);
  // old, dirty ice as it lies in eternal shade: dull white, veiled by dark dust, in ragged patches that fade into the ground
  const sheet = new THREE.PlaneGeometry(9, 9, 120, 120).rotateX(-Math.PI / 2).translate(cx, 0, cz), at = sheet.attributes.position;
  const colours = new Float32Array(at.count * 4), shade = new THREE.Color(), dust = new THREE.Color().setRGB(0.3, 0.28, 0.26, THREE.SRGBColorSpace);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), d = Math.hypot(x - cx, z - cz) / 4.4 + (noise(x * 0.9, z * 0.9) - 0.5) * 0.6;
    const dirt = smooth(noise(x * 1.7, z * 1.7) * 0.65 + noise(x * 5.5, z * 5.5) * 0.35 + d * 0.4, 0.4, 0.85);
    shade.setRGB(0.68, 0.72, 0.76, THREE.SRGBColorSpace).lerp(dust, dirt).multiplyScalar(0.9 + noise(x * 13, z * 13) * 0.2);
    colours.set([shade.r, shade.g, shade.b, 1 - smooth(d, 0.6, 0.95)], i * 4);
    at.setY(i, height(x, z) + 0.03 + noise(x * 2.6, z * 2.6) * 0.07 * (1 - dirt * 0.6) + noise(x * 9, z * 9) * 0.015);
  }
  sheet.setAttribute("color", new THREE.BufferAttribute(colours, 4));
  sheet.computeVertexNormals();
  scene.add(new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.6, metalness: 0, emissive: 0x05080c })));
  const ice = new THREE.MeshStandardMaterial({ color: 0x8b9298, roughness: 0.62, metalness: 0, emissive: 0x05080c });
  const n = phone ? 30 : 54, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 3; k++) {
    const block = new THREE.IcosahedronGeometry(1, 6), p = block.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.multiplyScalar(0.5 + noise(v.x * 2.2 + k * 9, v.y * 2.2 + v.z * 1.4) * 0.9 + noise(v.z * 6, v.x * 6 + v.y * 4) * 0.18);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    const blocks = new THREE.InstancedMesh(crease(block), ice, Math.ceil(n / 3));
    for (let i = 0; i < blocks.count; i++) {
      const a = random() * 6.2832, d = Math.sqrt(random()) * 3.4, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, big = 0.04 + random() ** 3 * 0.3;
      q.setFromEuler(e.set(random() * 0.9 - 0.45, random() * 6.3, random() * 0.9 - 0.45));
      m.compose(V(x, height(x, z) - big * 0.25, z), q, V(big, big * (0.5 + random() * 0.6), big * (0.7 + random() * 0.5)));
      blocks.setMatrixAt(i, m);
    }
    scene.add(blocks);
  }
  const sparks = Array.from({ length: phone ? 14 : 26 }, () => {
    const spark = glow(0.22, [[0, "rgba(200,230,255,0.8)"], [0.25, "rgba(120,185,255,0.3)"], [1, "rgba(0,0,0,0)"]]);
    const a = random() * 6.2832, d = Math.sqrt(random()) * 3.2, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    spark.position.set(x, height(x, z) + 0.2 + random() * 0.7, z);
    scene.add(spark);
    return spark;
  });
  return (now) => sparks.forEach((spark, i) => (spark.material.opacity = Math.max(0, Math.sin(now * 2.2 + i * 1.9)) ** 6));
}

export const mercury = {
  id: "mercury", gravity: 3.7, speed: 2.6, reach: 45, pitch: 0.06, look: V(0, 1.6, -10),
  spots: [[0, -6, 3], [-10, -8, 3.5], [9, -18, 4], [2, -12, 3]],
  tourShots: { 3: { x: -3, z: -11, yaw: -0.27, pitch: 0.56, fov: 82 } },
  height: heightOf({ seed: 63, rough: 0.55, bumps: 460, hills: 7, radius: 2439700, craters: [[11, -26, 6, 1.2], [-34, -60, 22, 4]] }),
  text: {
    de: { title: "Merkur", landing: "Landung auf dem kleinsten Planeten, dem nächsten an der Sonne.", note: "Die Sonne ist hier fast dreimal so breit wie bei uns.", jumped: "Gut 1 m hoch: Merkur zieht nur 38 % so stark wie die Erde.",
      spots: [["Heiß und eiskalt", "Die Farben am Boden zeigen die Wärme: Gelb ist am Tag über 400 °C heiß, blau im Schatten unter −170 °C."], ["Ein langer Tag", "Von Mittag zu Mittag vergehen 176 Erdentage, genau zwei Merkurjahre."], ["Eis trotz Hitze", "In Kratern an den Polen, wo nie Licht hinfällt, liegt Wassereis."], ["Die Sonde", "MESSENGER umkreiste als erste Sonde den Merkur, 2011 bis 2015. Ein Schirm aus Keramikgewebe hielt sie kühl. Am Ende stürzte sie auf den Planeten."]] },
    en: { title: "Mercury", landing: "Landing on the smallest planet, the closest to the Sun.", note: "The Sun looks almost three times as wide here as at home.", jumped: "A good 1 m high: Mercury pulls only 38 % as hard as the Earth.",
      spots: [["Hot and freezing", "The colours on the ground show warmth: yellow is over 400 °C by day, blue in the shade below −170 °C."], ["A long day", "From noon to noon takes 176 Earth days, exactly two Mercury years."], ["Ice despite the heat", "In craters at the poles, which light never reaches, there is water ice."], ["The probe", "MESSENGER was the first probe to orbit Mercury, 2011 to 2015. A shade of ceramic cloth kept it cool. In the end it crashed onto the planet."]] },
  },
  build(ctx) {
    const sun = V(0.22, 0.42, -0.88).normalize();
    const a = place(ctx, {
      sun, fill: [0xaab0c0, 0x6a625a, 1.1], sunLight: [0xfff6e8, 3.8], maps: { base: [130, 118, 106], spread: 34, stones: 600, pits: 380, seed: 91 }, rocks: 0x8a8076, mirror: [0x05070d, 0x6b6258],
    });
    const { scene, height, lang } = ctx;
    const star = sunFace(sun, 1.45);
    scene.add(stars(ctx.phone ? 1500 : 3000), star);
    // the crown round the huge disc, turning slowly: it could be seen with the eye here, since there is no air
    const crown = corona(33, 900 * Math.tan((1.45 * Math.PI) / 180) * 9);
    crown.position.copy(sun).multiplyScalar(905);
    scene.add(crown);
    a.done();
    // now and then the ground as a heat camera would see it, while the heat is being told of
    const word_ = lang === "de";
    const field = new THREE.PlaneGeometry(90, 90, 200, 200).rotateX(-Math.PI / 2).translate(0, 0, -18), spots_ = field.attributes.position;
    for (let i = 0; i < spots_.count; i++) spots_.setY(i, height(spots_.getX(i), spots_.getZ(i)) + 0.06);
    field.computeVertexNormals();
    const heat = new THREE.ShaderMaterial({
      uniforms: { uWave: { value: 0 }, uShow: { value: 0 }, uSun: { value: sun } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
      vertexShader: "varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uWave, uShow; uniform vec3 uSun; varying vec3 vP, vN;
        void main() {
          float warm = clamp(dot(normalize(vN), uSun) * 2.1 - 0.25, 0.0, 1.0);
          warm *= smoothstep(3.5, 6.5, distance(vP.xz, vec2(11.0, -26.0)));
          vec3 col = mix(vec3(0.02, 0.12, 0.9), vec3(0.45, 0.05, 0.6), smoothstep(0.0, 0.3, warm));
          col = mix(col, vec3(0.95, 0.1, 0.02), smoothstep(0.3, 0.62, warm));
          col = mix(col, vec3(1.0, 0.8, 0.1), smoothstep(0.62, 1.0, warm));
          float d = distance(vP.xz, vec2(0.0, -6.0));
          float front = exp(-pow((d - uWave) / 1.6, 2.0));
          float behind = (1.0 - smoothstep(uWave - 2.0, uWave, d)) * 0.5;
          float a = max(front * 0.85, behind) * uShow * (1.0 - smoothstep(34.0, 44.0, d));
          gl_FragColor = vec4(col + front * 0.25, a);
          #include <colorspace_fragment>
        }`,
    });
    scene.add(new THREE.Mesh(field, heat));
    const legend = tag(scene, word_ ? "Wärmekamera: gelb = heiß, blau = eiskalt" : "Heat camera: yellow = hot, blue = icy", V(0, 2.9, -12), 0.95);
    legend.visible = false;
    let telling = false, since = 0;
    // how we know: a probe that measured the ground with a laser, and radar that was sent from the Earth
    const word = lang === "de";
    const probe = messenger();
    probe.scale.setScalar(1.6);
    const quilt = plates("#efe6d2", "160,110,50", 57);
    quilt.repeat.set(2, 1);
    probe.traverse((o) => {
      o.castShadow = false;
      if (o.geometry?.parameters?.openEnded) (o.material.map = quilt), (o.material.needsUpdate = true);
    });
    scene.add(probe);
    const laser = beam(V(0, 10, -22), V(0, 0, -22), 0x60ff90, 0.05);
    const hit = glow(2.4, [[0, "rgba(120,255,160,1)"], [1, "rgba(0,0,0,0)"]]);
    scene.add(laser, hit);
    const name = tag(scene, word ? "MESSENGER: vermessen 2011 bis 2015" : "MESSENGER: mapped 2011 to 2015", V(0, 13, -22), 1.1);
    const far = V(-0.55, 0.36, -0.75).normalize();
    const earth = glow(5, [[0, "rgba(190,215,255,1)"], [0.2, "rgba(90,140,255,0.7)"], [1, "rgba(0,0,0,0)"]]);
    earth.position.copy(far).multiplyScalar(400);
    scene.add(earth);
    tag(scene, word ? "Erde: Radar 1965 maß die Drehung" : "Earth: radar measured the spin in 1965", far.clone().multiplyScalar(60).add(V(0, -2.4, 0)), 1.9);
    tag(scene, word ? "Krater am Pol: Radar fand Eis (1991)" : "Polar craters: radar found ice (1991)", V(11, 3.2, -26), 1.1);
    const glitter = polarIce(scene, height, 11, -26, ctx.phone);
    const frost = glow(7, [[0, "rgba(120,190,255,0.14)"], [1, "rgba(0,0,0,0)"]]);
    frost.position.set(11, height(11, -26) + 0.3, -26);
    scene.add(frost);
    return {
      bloom: [0.7, 0.6, 0.7],
      update(dt, now) {
        glitter(now);
        since = telling ? since + dt : 0;
        const round = since % 11;
        heat.uniforms.uWave.value = round * 8;
        heat.uniforms.uShow.value = telling ? smooth(round, 0, 0.6) * (1 - smooth(round, 8.5, 11)) : 0;
        legend.visible = telling && since > 1;
        crown.material.rotation = now * 0.012;
        const x = Math.sin(now * 0.17) * 6;
        probe.position.set(x, 10 + Math.sin(now * 0.3) * 0.4, -22);
        probe.rotation.set(0.25 + Math.sin(now * 0.4) * 0.12, 0.3 + Math.sin(now * 0.23) * 0.5, 0.1 + Math.sin(now * 0.31) * 0.1);
        name.position.set(x, 13.4, -22);
        laser.position.x = x;
        laser.material.opacity = 0.35 + 0.45 * Math.max(0, Math.sin(now * 9));
        hit.position.set(x, height(x, -22) + 0.2, -22);
      },
      telling: (dt, i) => (telling = i === 0),
    };
  },
};

export const parker = {
  id: "parker", watch: true, period: 58, exposure: 1.0,
  text: {
    de: { title: "Mit Parker an die Sonne", story: [[0, "Näher war niemand", "Am 24. Dezember 2024 flog die Sonde Parker 6,1 Millionen km über der Sonne vorbei."], [11, "690.000 km/h", "Damit ist sie das schnellste Ding, das Menschen je gebaut haben."], [22, "Der Schild", "Vorn hält ein 11 cm dicker Kohlenstoffschild rund 1.400 °C aus. Dahinter bleibt es zimmerwarm."], [31, "Mitten durch den Sturm", "Im September 2022 flog Parker durch einen gewaltigen Sonnensturm aus Gas und Magnetfeld und blieb heil."], [47, "Kochende Oberfläche", "Jede der hellen Zellen ist eine Blase heißen Gases, etwa 1.000 km breit."]] },
    en: { title: "With Parker to the Sun", story: [[0, "Nothing has been closer", "On 24 December 2024 the Parker probe passed 6.1 million km above the Sun."], [11, "690,000 km/h", "That makes it the fastest thing people have ever built."], [22, "The shield", "In front, 11 cm of carbon stands about 1,400 °C. Behind it, it stays room warm."], [31, "Right through the storm", "In September 2022 Parker flew through a huge solar storm of gas and magnetic field and came through unharmed."], [47, "A boiling surface", "Each bright cell is a bubble of hot gas about 1,000 km across."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx;
    scene.add(stars(phone ? 1500 : 3000));
    scene.add(new THREE.HemisphereLight(0x303040, 0x201008, 0.5));
    const way = V(0.2, 0.13, -1).normalize();
    sunLight(scene, way, 0xffc080, 3.4, phone, 8);
    const side = new THREE.DirectionalLight(0xb8c8ff, 1.3);
    side.position.set(3, 2, 4);
    scene.add(side);
    // the Sun from 6.1 million km above it: 11.6 degrees across
    const R = 400 * Math.sin((5.8 * Math.PI) / 180), centre = way.clone().multiplyScalar(400);
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec3 vP, vN; void main() { vP = normalize(position); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform float uTime; varying vec3 vP, vN;
        vec3 h3(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
        float cells(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 8.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 g = vec3(x, y, z), o = h3(i + g); vec3 r = g + 0.5 + 0.4 * sin(uTime * 0.6 + 6.28 * o) - f; d = min(d, dot(r, r)); }
          return sqrt(d); }
        void main() {
          float c = cells(vP * 38.0), big = cells(vP * 7.0 + 3.0), fine = cells(vP * 90.0);
          float heat = (1.0 - c) * 0.75 + (1.0 - fine) * 0.25 + (1.0 - big) * 0.3;
          float spot = smoothstep(0.34, 0.2, cells(vP * 3.1 + 11.0));
          vec3 col = mix(vec3(0.75, 0.16, 0.01), vec3(1.0, 0.55, 0.08), smoothstep(0.25, 0.65, heat));
          col = mix(col, vec3(1.0, 0.92, 0.55), smoothstep(0.65, 1.05, heat));
          col *= 1.0 - spot * 0.8;
          float mu = max(vN.z, 0.0);
          col *= 0.45 + 0.85 * mu;
          gl_FragColor = vec4(col * 1.25, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 72), material);
    sun.position.copy(centre);
    const corona = glow(R * 5.2, [[0, "rgba(255,200,120,0)"], [0.36, "rgba(255,190,100,0)"], [0.39, "rgba(255,170,70,0.95)"], [0.55, "rgba(255,120,40,0.22)"], [1, "rgba(120,40,10,0)"]]);
    corona.position.copy(centre);
    scene.add(sun, corona);
    // streamers of the corona and arches of glowing gas that stand on the limb
    const random = rand(23);
    const face = new THREE.Group();
    face.position.copy(centre);
    face.quaternion.setFromUnitVectors(V(0, 0, 1), way.clone().negate());
    scene.add(face);
    const ray = document.createElement("canvas");
    ray.width = 64;
    ray.height = 256;
    const rg = ray.getContext("2d"), grad = rg.createRadialGradient(32, 256, 0, 32, 256, 256);
    grad.addColorStop(0, "rgba(255,220,170,0.6)");
    grad.addColorStop(1, "rgba(255,140,60,0)");
    rg.fillStyle = grad;
    rg.beginPath(), rg.moveTo(22, 256), rg.lineTo(0, 0), rg.lineTo(64, 0), rg.lineTo(42, 256), rg.fill();
    const rayMap = new THREE.CanvasTexture(ray);
    const streamers = Array.from({ length: 26 }, (_, i) => {
      const len = R * (0.7 + random() * 2.2), shape = new THREE.PlaneGeometry(R * (0.2 + random() * 0.45), len).translate(0, len / 2 + R * 0.92, 0);
      const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: rayMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, side: THREE.DoubleSide }));
      mesh.rotation.z = (i / 26) * 6.2832 + random() * 0.2;
      face.add(mesh);
      return mesh;
    });
    const arches = [0.4, 1.7, 2.9, 4.4, 5.3].map((a, i) => {
      const size = R * (0.16 + random() * 0.24), hold = new THREE.Group();
      hold.rotation.z = a;
      for (let k = 0; k < 4; k++) {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(size * (1 - k * 0.11), R * (0.006 + random() * 0.012), 8, 64, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(k ? 1.7 : 2.6, 0.5 + k * 0.08, 0.08), transparent: true, opacity: 0.85 - k * 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
        arc.position.y = R * 0.985;
        arc.rotation.y = (random() - 0.5) * 0.7;
        hold.add(arc);
      }
      face.add(hold);
      return hold;
    });
    // the solar wind: a stream of glowing particles rushing outwards, past the probe
    const windCount = phone ? 500 : 1100, windAt = new Float32Array(windCount * 3), windSeed = Array.from({ length: windCount }, () => [random(), random(), random()]);
    const windShape = new THREE.BufferGeometry();
    windShape.setAttribute("position", new THREE.BufferAttribute(windAt, 3));
    const dot = glow(1, [[0, "rgba(255,255,255,1)"], [0.45, "rgba(255,255,255,0.7)"], [1, "rgba(255,255,255,0)"]]).material.map;
    const wind = new THREE.Points(windShape, new THREE.PointsMaterial({ map: dot, color: 0xffb46a, size: 0.09, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    wind.frustumCulled = false;
    scene.add(wind);
    const across = V(0, 1, 0).cross(way).normalize(), rise = way.clone().cross(across).normalize();
    // a coronal mass ejection: a great twisted loop of glowing gas that swells away from the Sun
    const flareCount = phone ? 2600 : 6000, flareAt = new Float32Array(flareCount * 3), flareSeed = Array.from({ length: flareCount }, () => [random(), random(), random()]);
    const flareShape = new THREE.BufferGeometry();
    flareShape.setAttribute("position", new THREE.BufferAttribute(flareAt, 3));
    const flare = new THREE.Points(flareShape, new THREE.PointsMaterial({ map: dot, color: new THREE.Color(2.2, 0.75, 0.14), size: 0.75, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    flare.frustumCulled = false;
    face.add(flare);
    const { probe, tags } = parkerProbe(scene, ctx.lang);
    scene.add(probe);
    mirror(renderer, scene, 0x100804, 0x502008, way);
    // across the way to the Sun, to look at the probe from the side
    const sideways = V(0, 1, 0).cross(way).normalize().negate(), upward = way.clone().cross(sideways).normalize();
    if (upward.y < 0) upward.negate();
    // the storm: rolling clouds of glowing gas and sparks that leave the Sun and sweeps over the probe
    const storm = (() => {
      const home = way.clone().multiplyScalar(12), back = way.clone().negate(), out = 400 - 12; // from the Sun towards the probe
      const u = V(0, 1, 0).cross(back).normalize(), w = back.clone().cross(u).normalize();
      const n = phone ? 500 : 1100, at_ = new Float32Array(n * 6), tint = new Float32Array(n * 6);
      const seeds = Array.from({ length: n }, () => [random() * 6.2832, Math.sqrt(random()), random() ** 2, random()]);
      seeds.forEach(([, , deep], i) => {
        const hot_ = deep < 0.15 ? [0.9, 0.82, 0.7] : [0.8, 0.4, 0.14];
        tint.set([...hot_, 0, 0, 0], i * 6);
      });
      const shape = new THREE.BufferGeometry();
      shape.setAttribute("position", new THREE.BufferAttribute(at_, 3));
      shape.setAttribute("color", new THREE.BufferAttribute(tint, 3));
      const streaks = new THREE.LineSegments(shape, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      streaks.frustumCulled = false;
      // billows: ragged, many-sized noise with soft edges, hot inside
      const billow = (kind) => {
        const size = 256, c = document.createElement("canvas");
        c.width = c.height = size;
        const g = c.getContext("2d"), image = g.createImageData(size, size);
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++) {
            const u = x / size - 0.5, v = y / size - 0.5;
            let f = 0, a = 0.5, p = u * 5 + kind * 13, q = v * 5 + kind * 7;
            for (let k = 0; k < 5; k++) f += a * noise(p, q), [p, q] = [p * 1.7 - q * 1.1 + 2, p * 1.1 + q * 1.7 + 5], (a *= 0.55);
            const d = Math.hypot(u, v) * 2 + (f - 0.5) * 1.1, body = Math.max(0, 1 - d), wisp = Math.max(0, f - 0.36) * 2.2;
            const alpha = Math.min(1, body * wisp * 2.4);
            image.data.set([255, 90 + 150 * body * body, 25 + 130 * body ** 3, alpha * 255], (y * size + x) * 4);
          }
        g.putImageData(image, 0, 0);
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
      };
      const maps = [1, 2, 3, 4, 5].map(billow);
      const clouds = Array.from({ length: phone ? 90 : 170 }, (_, i) => {
        const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[i % 5], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
        scene.add(puff);
        return { puff, turn: random() * 6.2832, wide: Math.sqrt(random()), deep: random(), size: 5 + random() ** 2 * 15, spin: (random() - 0.5) * 0.7, phase: random() };
      });
      const sheath = glow(1, [[0, "rgba(255,240,210,0.95)"], [0.25, "rgba(255,150,60,0.55)"], [1, "rgba(255,80,20,0)"]]);
      const glare = new THREE.PointLight(0xff7a28, 0, 40, 1.6);
      sheath.position.copy(home).addScaledVector(back, -1.25);
      glare.position.copy(home).addScaledVector(back, -3.5);
      scene.add(sheath, glare);
      const flash = glow(30, [[0, "rgba(255,230,190,0.9)"], [0.3, "rgba(255,150,70,0.35)"], [1, "rgba(0,0,0,0)"]]);
      flash.position.copy(home);
      const name_ = tag(scene, ctx.lang === "de" ? "Sonnensturm" : "Solar storm", V(0, 0, 0), 0.6);
      scene.add(streaks, flash);
      const v = V(0, 0, 0), middle = V(0, 0, 0);
      return (t, now) => {
        const on = t > 31 && t < 47;
        streaks.visible = flash.visible = sheath.visible = on;
        clouds.forEach((c) => (c.puff.visible = on));
        glare.intensity = 0;
        name_.visible = t > 32.5 && t < 37;
        if (!on) return 0;
        // distance of the front behind (+) or beyond (-) the probe, counted from the Sun
        const front = t < 37.5 ? (1 - smooth(t, 31, 37.5)) * 150 : -(t - 37.5) * 6;
        middle.copy(home).addScaledVector(back, -front);
        seeds.forEach(([a, r, deep, s], i) => {
          const wide = r * 30, lag = deep * 40 + r * r * 9 - ((now * (10 + s * 16)) % 6), long = 0.5 + s * 2.6;
          v.copy(middle).addScaledVector(back, -lag).addScaledVector(u, Math.cos(a) * wide).addScaledVector(w, Math.sin(a) * wide);
          v.toArray(at_, i * 6);
          v.addScaledVector(back, -long).toArray(at_, i * 6 + 3);
        });
        shape.attributes.position.needsUpdate = true;
        const fade = smooth(t, 31, 32.5) * (1 - smooth(t, 43, 47));
        clouds.forEach((c, i) => {
          const curl = c.turn + now * c.spin * 0.5, wide = c.wide * 24 * (0.6 + 0.4 * smooth(t, 31, 40));
          const lag = c.deep * 34 + c.wide * c.wide * 8 - 2 + Math.sin(now * 1.4 + c.phase * 6) * 1.2;
          c.puff.position.copy(middle).addScaledVector(back, -lag).addScaledVector(u, Math.cos(curl) * wide).addScaledVector(w, Math.sin(curl) * wide);
          c.puff.scale.setScalar(c.size * (1 + 0.16 * Math.sin(now * 2.1 + i)));
          c.puff.material.rotation = c.phase * 6.2832 + now * c.spin;
          c.puff.material.opacity = fade * (c.deep < 0.12 ? 0.55 : 0.28) * (0.8 + 0.2 * Math.sin(now * 6 + i * 2.3));
        });
        const hit_ = smooth(t, 36.2, 37.7) * (1 - smooth(t, 43, 46.5));
        const flicker = 0.82 + 0.18 * Math.sin(now * 23) * Math.sin(now * 7.3);
        sheath.scale.setScalar(2.4 + flicker * 1.8);
        sheath.material.opacity = hit_ * 0.8 * flicker;
        glare.intensity = hit_ * 55 * flicker;
        flash.material.opacity = Math.exp(-((t - 37.6) ** 2) * 2.2) * 0.9;
        name_.position.copy(middle).addScaledVector(u, 0).addScaledVector(w, 4);
        return hit_;
      };
    })();
    const at = V(0, 0, 0), eye = V(0, 0, 0), aim = V(0, 0, 0);
    const studio = new THREE.DirectionalLight(0xdce6ff, 2.2); // so that the side turned to the eye can be read
    studio.position.copy(sideways).add(upward).multiplyScalar(5);
    scene.add(studio);
    return {
      bloom: [0.85, 0.65, 0.72],
      watch(now, cam) {
        material.uniforms.uTime.value = now;
        streamers.forEach((r, i) => (r.material.opacity = 0.3 + 0.2 * Math.sin(now * 0.5 + i * 2.1)));
        arches.forEach((h, i) => h.scale.setScalar(1 + 0.04 * Math.sin(now * 0.9 + i * 1.7)));
        for (let i = 0; i < windCount; i++) {
          const [a, b, c] = windSeed[i], far = 40 - ((now * (7 + c * 5) + a * 44) % 44), turn = b * 6.2832, wide = 1.8 + c * 9;
          V(0, 0, 0).addScaledVector(way, far).addScaledVector(across, Math.cos(turn) * wide).addScaledVector(rise, Math.sin(turn) * wide).toArray(windAt, i * 3);
        }
        windShape.attributes.position.needsUpdate = true;
        // the loop bursts out twice in each round: foot points stay on the limb, the arch swells and fades
        const burst = ((now + 6) % 22) / 22, reach = R * (0.15 + burst * 1.9);
        for (let i = 0; i < flareCount; i++) {
          const [a, b, c] = flareSeed[i], arc = a * Math.PI, twist = arc * 9 + b * 6.2832 + now * 0.7, thick = R * (0.02 + burst * 0.16) * c;
          const out = R * 0.97 + Math.sin(arc) * reach + Math.cos(twist) * thick, side = Math.cos(arc) * (R * 0.22 + reach * 0.5) + Math.sin(twist) * thick;
          flareAt[i * 3] = Math.cos(2.25) * out - Math.sin(2.25) * side;
          flareAt[i * 3 + 1] = Math.sin(2.25) * out + Math.cos(2.25) * side;
          flareAt[i * 3 + 2] = (b - 0.5) * thick * 2;
        }
        flareShape.attributes.position.needsUpdate = true;
        flare.material.opacity = 0.85 * smooth(burst, 0, 0.08) * (1 - smooth(burst, 0.55, 1));
        const t = now % 58;
        at.set(0, 0, 0).addScaledVector(way, 12);
        const shaken = storm(t, now);
        // four views: the approach, rushing past, the shield from the side with its instruments, close over the boiling surface
        const near = smooth(t, 20, 23) * (1 - smooth(t, 47, 50)), over = smooth(t, 47, 50.5) * (1 - smooth(t, 56, 58));
        probe.position.copy(at);
        probe.quaternion.setFromUnitVectors(V(1, 0, 0), way);
        probe.rotateX(Math.sin(now * 0.2) * 0.25);
        eye.copy(at).addScaledVector(way, -8 + Math.sin(now * 0.12)).addScaledVector(sideways, 3.4).addScaledVector(upward, 2.4);
        eye.lerp(at.clone().addScaledVector(sideways, cam.aspect < 1 ? 9.5 : 7).addScaledVector(upward, 1.6).addScaledVector(way, -1.6), near);
        eye.lerp(way.clone().multiplyScalar(250), over);
        aim.copy(at).addScaledVector(way, 3.5 * (1 - near)).addScaledVector(upward, -0.8 * (1 - near));
        aim.lerp(centre, over);
        // the probe and the eye shake while the storm runs through
        probe.position.x += Math.sin(now * 47) * 0.05 * shaken;
        probe.position.y += Math.sin(now * 39) * 0.06 * shaken;
        eye.y += Math.sin(now * 31) * 0.05 * shaken;
        eye.x += Math.sin(now * 23) * 0.04 * shaken;
        cam.position.copy(eye);
        cam.fov = 60 - over * 22;
        cam.updateProjectionMatrix();
        cam.lookAt(aim);
        probe.visible = over < 0.6;
        tags.forEach((label) => (label.visible = near > 0.9));
      },
    };
  },
};

// Parker Solar Probe, the shield towards +x: white coating on carbon foam, the four aerials and the small cup that look round it, the cameras,
// the particle counters, the cooled solar wings that fold into the shadow, the boom with the magnetometers
function parkerProbe(scene, lang) {
  const probe = new THREE.Group(), m = materials(), p = parts(probe);
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.85, emissive: 0x3a1c08 });
  const foam = new THREE.MeshStandardMaterial({ color: 0x23201e, roughness: 0.95 });
  p.cyl(1.35, 1.35, 0.2, foam, [1.0, 0, 0], [0, 0, Math.PI / 2], 8);
  p.cyl(1.36, 1.36, 0.03, white, [1.115, 0, 0], [0, 0, Math.PI / 2], 8);
  p.add(new THREE.TorusGeometry(1.34, 0.022, 6, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.9, 0.25) }), [1.1, 0, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832;
    p.rod([0.9, Math.cos(a) * 0.95, Math.sin(a) * 0.95], [0.15, Math.cos(a) * 0.55, Math.sin(a) * 0.55], 0.028, m.metal);
  }
  p.cyl(0.55, 0.55, 1.5, m.gold, [-0.6, 0, 0], [0, 0, Math.PI / 2], 6);
  for (const x of [0.1, -0.6, -1.3]) p.add(new THREE.TorusGeometry(0.56, 0.025, 6, 6), m.metal, [x, 0, 0], [0, Math.PI / 2, 0]);
  p.cyl(0.68, 0.68, 0.42, m.dark, [0.05, 0, 0], [0, 0, Math.PI / 2], 24); // the radiators of the cooling water
  for (const s of [-1, 1]) {
    p.rod([-0.6, 0, s * 0.5], [-0.75, 0, s * 0.82], 0.05, m.metal);
    p.box(0.62, 0.05, 0.86, m.panel, [-0.82, 0, s * 1.16], [s * 0.55, 0, 0]);
  }
  p.rod([-1.3, 0, 0], [-3.3, 0, 0], 0.03, m.metal);
  for (const x of [-2.3, -3.3]) p.box(0.16, 0.14, 0.14, m.gold, [x, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3, y = Math.cos(a), z = Math.sin(a);
    p.rod([0.78, y * 0.7, z * 0.7], [0.66, y * 2.7, z * 2.7], 0.016, m.metal);
    p.cyl(0.035, 0.035, 0.12, m.gold, [0.77, y * 0.78, z * 0.78], [a, 0, 0]);
  }
  p.cyl(0.17, 0.11, 0.2, m.metal, [1.05, -1.52, 0.25], [0, 0, -Math.PI / 2], 24); // the cup that looks into the solar wind
  p.rod([0.3, -0.7, 0.25], [1.0, -1.52, 0.25], 0.025, m.metal);
  p.box(0.34, 0.26, 0.3, m.dark, [-0.35, 0.6, 0.25]); // the cameras
  p.cyl(0.09, 0.11, 0.18, m.metal, [-0.12, 0.62, 0.25], [0, 0, -Math.PI / 2]);
  p.box(0.3, 0.2, 0.24, m.gold, [-0.8, -0.62, -0.2]); // the particle counters
  p.cyl(0.07, 0.07, 0.14, m.dark, [-0.8, -0.76, -0.2]);
  const word = lang === "de";
  // tags ride with the probe
  const tags = [
    [word ? "Hitzeschild: 11 cm" : "Heat shield: 11 cm", V(1.1, 1.95, 0)],
    [word ? "Antennen" : "Aerials", V(0.5, -2.6, 0)],
    [word ? "Kameras" : "Cameras", V(-0.7, 1.15, 0)],
    [word ? "Solarflügel" : "Solar wings", V(-1.6, -0.85, 0)],
    [word ? "Magnetfeldmesser" : "Magnetometers", V(-3.0, 0.45, 0)],
  ].map(([text, at]) => tag(probe, text, at, 0.34));
  return { probe, tags };
}

// ---- Mars
export const marsDay = (sun) => airSky({ low: 0xcf9a72, mid: 0xc08a66, top: 0x8a6250, halo: 0x8090a8, sun, tight: 14, disc: 0.0032, clouds: 0.12 });
const MARS = (sun, more = {}) => ({ sun, sky: marsDay(sun), fog: [0xc4906c, 0.0042], fill: [0xf0c0a0, 0x70402a, 1.15], sunLight: [0xffe8d0, 2.4], maps: RED, rocks: 0x8a4a30, mirror: [0xc08a66, 0x5a2a18], ...more });

export const jezero = {
  id: "jezero", gravity: 3.72, speed: 2.6, reach: 45, blocks: [[-3, -9, 2.3]], pitch: -0.05, look: V(0, 1, -9),
  spots: [[0.2, -6, 3], [8, -6, 3], [-4, -24, 5]],
  // a river delta: a flat-topped bank of layers ahead
  height: heightOf({ seed: 71, rough: 0.5, bumps: 130, hills: 16, radius: 3389500, shape: (x, z, h) => {
    const edge = smooth(-z + noise(x / 16, 1) * 14 + Math.abs(x) * 0.1, 46, 62);
    const step = Math.floor(edge * 4) / 4 + smooth((edge * 4) % 1, 0.55, 1) / 4;
    return h * (1 - edge * 0.5) + step * 7 * (1 - smooth(-z, 110, 150));
  } }),
  text: {
    de: { title: "Mars: Jezero-Krater", landing: "Landung in einem uralten See auf dem Mars.", note: "Vor rund 3,5 Milliarden Jahren mündete hier ein Fluss.", jumped: "Etwa 1,2 m hoch: Mars zieht nur 38 % so stark wie die Erde.",
      spots: [["Perseverance", "Rover der NASA (Mission Mars 2020), seit 2021 hier. Er sucht nach Spuren von Leben und füllt Gestein in Röhrchen. Sie sollten zur Erde geholt werden, doch die Mission dafür ist seit 2026 gestrichen."], ["Ingenuity", "Der kleine Hubschrauber flog 2021 als erstes Fluggerät auf einem anderen Planeten, insgesamt 72 Mal."], ["Das Delta", "Die Stufen vorn sind ein Flussdelta. In solchem Schlamm blieben auf der Erde Spuren alten Lebens erhalten."]] },
    en: { title: "Mars: Jezero crater", landing: "Landing in an ancient lake on Mars.", note: "About 3.5 billion years ago a river flowed in here.", jumped: "About 1.2 m high: Mars pulls only 38 % as hard as the Earth.",
      spots: [["Perseverance", "NASA’s rover (the Mars 2020 mission), here since 2021. It looks for signs of life and fills tubes with rock. They were to be fetched to Earth, but the mission for that was dropped in 2026."], ["Ingenuity", "In 2021 this little helicopter made the first powered flight on another planet, and 72 in all."], ["The delta", "The steps ahead are a river delta. On the Earth, mud like this has kept traces of ancient life."]] },
  },
  build(ctx) {
    const a = place(ctx, MARS(V(0.55, 0.62, 0.45), { tint: (x, z, y) => (y > 0.8 ? (Math.floor(y * 1.6) % 2 ? [1.22, 1.14, 1.02] : [0.85, 0.82, 0.8]) : [1, 1, 1]) }));
    const { scene, height, lang, phone } = ctx;
    const word = lang === "de";
    const car = rover(scene, height, -3, -9);
    const heli = helicopter(scene, height, 8, -8);
    mud(scene, height, 1, -19, 10, phone);
    tag(scene, word ? "Tonstein: uralter Schlamm" : "Mudstone: ancient mud", V(1, height(1, -19) + 1.5, -19), 0.62);
    // the sample tubes laid down at "Three Forks", in a zigzag
    const m = materials(), random = rand(8);
    for (let i = 0; i < 10; i++) {
      const x = -8 + (i % 2) * 1.2, z = -2 - i * 1.5;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 16), i % 3 ? m.metal : m.gold);
      tube.rotation.set(0, random() * 3, Math.PI / 2);
      tube.position.set(x, height(x, z) + 0.06, z);
      tube.castShadow = true;
      scene.add(tube);
    }
    tag(scene, word ? "Probenröhrchen" : "Sample tubes", V(-7.4, height(-7.4, -6) + 1.1, -6), 0.45);
    // wheel tracks and the dust the rotors raise
    const track = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.09).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a1a0c, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 900);
    track.count = 0;
    track.frustumCulled = false;
    scene.add(track);
    let laid = 0, since = 0;
    const n = phone ? 120 : 260, dustAt = new Float32Array(n * 3);
    const dustShape = new THREE.BufferGeometry();
    dustShape.setAttribute("position", new THREE.BufferAttribute(dustAt, 3));
    const dust = new THREE.Points(dustShape, new THREE.PointsMaterial({ color: 0xe8a878, size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
    dust.frustumCulled = false;
    scene.add(dust);
    a.done();

    const keepIn = (pos, reach) => {
      const d = Math.hypot(pos.x, pos.z);
      if (d > reach) (pos.x *= reach / d), (pos.z *= reach / d);
    };
    let h = car.g.rotation.y, mark = new THREE.Matrix4(), q = new THREE.Quaternion();
    const behind = (rig, cam, pos, angle, far, up, pitch) => {
      rig.position.copy(pos);
      const y = Math.max(0.5, up - pitch * far * 0.8);
      cam.position.set(Math.sin(angle) * far, y, Math.cos(angle) * far);
      const floor = height(pos.x + cam.position.x, pos.z + cam.position.z) + 0.5 - pos.y;
      if (cam.position.y < floor) cam.position.y = floor;
      cam.lookAt(pos.x, pos.y + 0.9, pos.z);
    };
    const driver = {
      name: word ? "Rover fahren" : "Drive the rover",
      hint: word ? "Kreis: vor und zurück, links und rechts lenken. Wischen: umschauen. (Echt fährt er nur etwa 150 m in der Stunde.)" : "Circle: forward and back, steer left and right. Swipe: look round. (Really it does only about 150 m an hour.)",
      drive(dt, ahead, side) {
        const go = ahead * 3 * dt;
        h -= side * dt * 1.3 * (ahead < -0.1 ? -1 : 1);
        const pos = car.g.position;
        pos.x -= Math.sin(h) * go;
        pos.z -= Math.cos(h) * go;
        keepIn(pos, 42);
        pos.y = height(pos.x, pos.z);
        const fx = -Math.sin(h), fz = -Math.cos(h);
        const pitch = Math.atan2(height(pos.x + fx, pos.z + fz) - height(pos.x - fx, pos.z - fz), 2);
        const roll = Math.atan2(height(pos.x - fz, pos.z + fx) - height(pos.x + fz, pos.z - fx), 2);
        car.g.rotation.set(pitch, h, roll, "YXZ");
        car.wheels.forEach((w) => (w.rotation.x -= go / 0.3));
        since += Math.abs(go);
        if (since > 0.16) {
          since = 0;
          for (const s of [-1.16, 1.16]) {
            const x = pos.x + Math.cos(h) * s, z = pos.z - Math.sin(h) * s;
            mark.compose(V(x, height(x, z) + 0.015, z), q.setFromAxisAngle(V(0, 1, 0), h), V(1, 1, 1));
            track.setMatrixAt(laid % 900, mark);
            laid += 1;
          }
          track.count = Math.min(900, laid);
          track.instanceMatrix.needsUpdate = true;
        }
      },
      eye: (rig, cam, yaw, pitch) => behind(rig, cam, car.g.position, h + yaw, 6, 3, pitch),
    };
    let hh = 0, alt = 0, rotor = 1;
    const flier = {
      name: word ? "Drohne fliegen" : "Fly the drone",
      flies: true,
      hint: word ? "Kreis: fliegen und drehen. ▲ ▼: steigen und sinken. Ingenuity flog 72 Mal, bis 24 m hoch." : "Circle: fly and turn. ▲ ▼: climb and sink. Ingenuity flew 72 times, up to 24 m high.",
      drive(dt, ahead, side, up) {
        const pos = heli.g.position;
        if (up > 0 && alt < 0.3) alt = 0.3;
        alt = Math.min(24, Math.max(0, alt + up * dt * 3.5));
        if (alt > 0.1) {
          hh -= side * dt * 1.5;
          pos.x -= Math.sin(hh) * ahead * 6 * dt;
          pos.z -= Math.cos(hh) * ahead * 6 * dt;
          keepIn(pos, 45);
          heli.g.rotation.set(-ahead * 0.18, hh, side * 0.12, "YXZ");
        } else heli.g.rotation.set(0, hh, 0);
        pos.y = height(pos.x, pos.z) + alt;
      },
      eye: (rig, cam, yaw, pitch) => behind(rig, cam, heli.g.position, hh + yaw, 3, 1.3, pitch),
    };
    return {
      vehicles: [driver, flier],
      update(dt, now) {
        rotor = alt > 0.05 ? 1.6 : 0.5;
        heli.spin(dt, rotor);
        const pos = heli.g.position, low = alt > 0.05 && alt < 2.5;
        dust.material.opacity = low ? 0.7 * (1 - alt / 2.5) : 0;
        if (low)
          for (let i = 0; i < n; i++) {
            const a = i * 2.39996 + now * 2, r = ((i * 0.071 + now * 1.7) % 1) * 2.2 + 0.2, x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r;
            dustAt.set([x, height(x, z) + 0.05 + ((i % 9) / 9) * r * 0.35, z], i * 3);
          }
        dustShape.attributes.position.needsUpdate = true;
      },
    };
  },
};

// a bed of dried, cracked mud: plates with dark gaps, fading out at its edge
function mud(scene, height, cx, cz, radius, phone) {
  // old lake mud broken into polygons about 80 cm across: every plate stands proud, its edges curled up a little, and between them real cracks
  const random = rand(61), size = 0.85, parts = phone ? 230 : 400;
  const seed = (i, j) => {
    const a = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, b = Math.sin(i * 269.5 + j * 183.3) * 43758.5453;
    return [(i + 0.12 + (a - Math.floor(a)) * 0.76) * size, (j + 0.12 + (b - Math.floor(b)) * 0.76) * size, (a * 7.3) % 1];
  };
  const shape = new THREE.PlaneGeometry(radius * 2, radius * 2, parts, parts).rotateX(-Math.PI / 2);
  const at = shape.attributes.position, colours = new Float32Array(at.count * 4), tint = new THREE.Color();
  for (let k = 0; k < at.count; k++) {
    const x = at.getX(k), z = at.getZ(k);
    const u = x + (noise(x * 3.1, z * 3.1) - 0.5) * 0.14, v = z + (noise(z * 3.1 + 5, x * 3.1) - 0.5) * 0.14;
    const i = Math.floor(u / size), j = Math.floor(v / size);
    let one = 1e9, two = 1e9, tone = 0;
    for (let b = j - 1; b <= j + 1; b++)
      for (let a = i - 1; a <= i + 1; a++) {
        const [sx, sz, t] = seed(a, b), d = Math.hypot(u - sx, v - sz);
        if (d < one) (two = one), (one = d), (tone = Math.abs(t));
        else if (d < two) two = d;
      }
    const edge = two - one, plate = smooth(edge, 0.015, 0.1);
    const fade = 1 - smooth(Math.hypot(x, z) / radius + (noise(x / 1.6, z / 1.6) - 0.5) * 0.35, 0.65, 0.98);
    const curl = 0.035 * Math.exp(-(((edge - 0.13) / 0.07) ** 2)) * (0.4 + tone);
    at.setY(k, height(x + cx, z + cz) + 0.015 + (plate * 0.085 + curl * plate + noise(x * 9, z * 9) * 0.008) * fade);
    const grain = 0.86 + noise(x * 14, z * 14) * 0.2 + noise(x * 2.3, z * 2.3) * 0.14;
    tint.setRGB(0.68, 0.47, 0.35, THREE.SRGBColorSpace).multiplyScalar((0.22 + 0.78 * plate) * grain * (0.9 + tone * 0.3) * (1 + curl * 5));
    colours.set([tint.r, tint.g, tint.b, fade], k * 4);
  }
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 4));
  shape.computeVertexNormals();
  const sheet = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ ...surfaceMaps({ base: [205, 200, 196], spread: 34, stones: 900, pits: 70, seed: 27 }, radius, phone ? 512 : 1024), normalScale: new THREE.Vector2(1.5, 1.5), vertexColors: true, transparent: true, roughness: 0.95 }));
  sheet.position.set(cx, 0, cz);
  sheet.receiveShadow = true;
  scene.add(sheet);
}

export const olympus = {
  id: "olympus", gravity: 3.72, speed: 2.8, reach: 40, edge: -10, pitch: -0.24, look: V(0, -4, -40),
  spots: [[0.5, -4, 2.5], [-10, -5, 4], [11, -4, 4]],
  // the rim of the summit caldera: ahead the ground drops steeply to a flat floor, far away the other wall
  height: heightOf({ seed: 83, rough: 0.45, bumps: 150, radius: 3389500, shape: (x, z, h) => {
    const n = noise(x / 40, 5) * 7;
    const slope = smooth(-z, 0, 15) * 6, down = smooth(-z + n * 0.5, 13, 44), wall = Math.max(smooth(-z + noise(x / 60, 9) * 60 + noise(x / 23, z / 40) * 14, 250, 420), smooth(Math.abs(x + z * 0.12) + noise(z / 45, 3) * 80 + noise(z / 13, 8) * 24, 190, 360) * smooth(-z, 30, 90));
    const steps = Math.floor(wall * 5) / 5 + smooth((wall * 5) % 1, 0.3, 1) / 5;
    const pit = 1 - smooth(Math.hypot(x - 34 + n, (z + 150) * 1.4), 52, 70);
    return h * (1 - down * 0.8) - slope - down * 135 - pit * 45 + steps * 176 + smooth(down, 0.1, 0.9) * (1 - smooth(down, 0.9, 1)) * (noise(x / 6, z / 6) - 0.5) * 12;
  } }),
  text: {
    de: { title: "Mars: Gipfel des Olympus Mons", landing: "Landung am Kraterrand auf dem höchsten Vulkan des Sonnensystems.", note: "Etwa 22 km hoch, zweieinhalbmal so hoch wie der Mount Everest.", jumped: "Etwa 1,2 m hoch, bei 38 % der Erdschwere.",
      spots: [["Die Caldera", "Der eingestürzte Gipfelkrater ist etwa 80 km lang und bis zu 3 km tief."], ["So flach, so breit", "Der Berg ist rund 600 km breit. Seine Hänge sind so sanft, dass man oben keinen Gipfel sieht."], ["Dünne Luft", "Hier oben ist die Luft noch viel dünner als unten auf dem Mars. Der Himmel wird dunkel."]] },
    en: { title: "Mars: summit of Olympus Mons", landing: "Landing on the crater rim of the tallest volcano in the Solar System.", note: "About 22 km high, two and a half times Mount Everest.", jumped: "About 1.2 m high, at 38 % of the Earth's gravity.",
      spots: [["The caldera", "The collapsed summit crater is about 80 km long and up to 3 km deep."], ["So flat, so wide", "The mountain is about 600 km wide. Its slopes are so gentle that no peak is seen from the top."], ["Thin air", "Up here the air is far thinner than lower down on Mars. The sky turns dark."]] },
  },
  build(ctx) {
    const sun = V(0.6, 0.5, 0.35).normalize();
    const a = place(ctx, MARS(sun, {
      sky: airSky({ low: 0xa87860, mid: 0x5a4050, top: 0x0e0c18, halo: 0x506080, sun, tight: 20, disc: 0.0032 }), fog: [0xa87860, 0.0022], fill: [0xb0a0b8, 0x603020, 0.9], sunLight: [0xfff0e0, 2.8],
      maps: { base: [134, 82, 54], spread: 34, stones: 900, pits: 40, cracks: 12, seed: 47 }, mirror: [0x201828, 0x5a2a18], half: 900,
      // the walls show the lava flows, one over the other
      tint: (x, z, y) => (y < -8 ? [[1.2, 1.05, 0.95], [0.7, 0.66, 0.68], [1.02, 0.9, 0.84], [0.84, 0.78, 0.76]][Math.floor((y + 400 + noise(x / 14, z / 14) * 4) / 9) % 4] : [1, 1, 1]),
    }));
    const word = ctx.lang === "de";
    tag(ctx.scene, word ? "Gegenüber: die andere Wand, 80 km entfernt" : "Across: the far wall, 80 km away", V(-20, 46, -380), 14);
    a.done();
  },
};

export const valles = {
  id: "valles", gravity: 3.72, speed: 2.8, reach: 36, edge: -10, pitch: -0.24, look: V(0, -12, -45),
  spots: [[0.5, -4.5, 2.5], [-11, -5, 4], [11, -5, 4]],
  // the rim we stand on, and beyond it the canyon running straight ahead until it is lost in the dust: stepped walls, side gullies
  height: heightOf({ seed: 95, rough: 0.6, bumps: 110, radius: 3389500, shape: (x, z, h) => {
    const n = noise(x / 34, 2) * 6 + noise(x / 9, 7) * 2;
    const slope = smooth(-z, 0, 15) * 6, down = smooth(-z + n, 17, 46);
    const off = Math.abs(x - gorge(z)) + noise(z / 23, x / 31) * 26 + noise(z / 7, x / 8) * 7;
    const wall = smooth(off, 52, 125);
    const steps = Math.floor(wall * 7) / 7 + smooth((wall * 7) % 1, 0.35, 1) / 7;
    const spur = Math.max(0, noise(z / 41, 3.3) - 0.55) * 60 * smooth(off, 30, 70);
    const bed = -92 + noise(x / 16, z / 16) * 5 + spur;
    const floor = bed + (-4 + noise(x / 40, z / 40) * 14 - bed) * steps;
    return (h - slope) * (1 - down) + down * (floor + h * 0.4);
  } }),
  text: {
    de: { title: "Mars: Valles Marineris", landing: "Landung am Rand der größten Schlucht des Sonnensystems.", note: "Bis zu 7 km tief. Mit „Durch die Schlucht fliegen“ geht es hinein.", jumped: "Etwa 1,2 m hoch. Bitte nicht zu nah am Rand.",
      spots: [["Die Schlucht", "Rund 4.000 km lang und mehrere hundert km breit. Der Grand Canyon ginge darin unter."], ["Schichten", "In den Wänden liegen Gesteinsschichten aus Milliarden Jahren übereinander."], ["Ein Riss", "Sie entstand vor allem, als die Kruste aufriss, nicht wie der Grand Canyon durch einen Fluss."]] },
    en: { title: "Mars: Valles Marineris", landing: "Landing on the edge of the largest canyon in the Solar System.", note: "Up to 7 km deep. “Fly through the canyon” takes you in.", jumped: "About 1.2 m high. Mind the edge.",
      spots: [["The canyon", "About 4,000 km long and several hundred km wide. The Grand Canyon would be lost in it."], ["Layers", "Its walls stack rock layers from billions of years."], ["A crack", "It formed mainly as the crust split, not by a river like the Grand Canyon."]] },
  },
  build(ctx) {
    const layers = (x, z, y) => (y < -6 ? [[1.25, 1.08, 0.94], [0.72, 0.68, 0.7], [1.05, 0.9, 0.82], [0.88, 0.82, 0.8]][Math.floor((y + 200 + noise(x / 9, z / 9) * 3) / 6.5) % 4] : [1, 1, 1]);
    const a = place(ctx, MARS(V(0.75, 0.42, 0.2), { fog: [0xc4906c, 0.0008], tint: layers, half: 2600, jagged: true }));
    const { scene, height, lang } = ctx;
    const word = lang === "de";
    tag(scene, word ? "4.000 km in diese Richtung" : "4,000 km this way", V(gorge(-190), 6, -190), 7);
    tag(scene, word ? "Grand Canyon: nur 1,8 km tief" : "Grand Canyon: only 1.8 km deep", V(gorge(-75) - 9, -42, -75), 2.4);
    // the morning haze that lies in the canyon
    const haze = [];
    const soft = glow(1, [[0, "rgba(232,190,160,0.5)"], [1, "rgba(232,190,160,0)"]]).material.map;
    for (let i = 0; i < 74; i++) {
      const z = -60 - i * 30, sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.55 }));
      sprite.position.set(gorge(z) + (noise(i, 2) - 0.5) * 60, -76 + noise(i, 7) * 10, z);
      sprite.scale.set(90, 16, 1);
      scene.add(sprite);
      haze.push(sprite);
    }
    a.done();
    const pos = V(0, 4, -20);
    let h = 0;
    const flight = {
      name: word ? "Durch die Schlucht fliegen" : "Fly through the canyon",
      flies: true,
      hint: word ? "Es fliegt von selbst. Kreis: schneller, langsamer, lenken. ▲ ▼: steigen und sinken. Wischen: umschauen." : "It flies by itself. Circle: faster, slower, steer. ▲ ▼: climb and sink. Swipe: look round.",
      drive(dt, ahead, side, up) {
        const go = (26 + ahead * 34) * dt;
        h -= side * dt * 0.9;
        h *= 1 - dt * 0.25;
        pos.z -= Math.cos(h) * go;
        pos.x -= Math.sin(h) * go;
        // the canyon turns, and the flight turns with it
        pos.x += (gorge(pos.z) - pos.x) * Math.min(1, dt * 0.5) * (Math.abs(side) > 0.1 ? 0 : 1);
        if (pos.z < -1350) pos.set(gorge(-20), pos.y, -20);
        if (pos.z > -16) pos.z = -16;
        pos.y = Math.min(45, Math.max(height(pos.x, pos.z) + 5, pos.y + up * dt * 26 - (pos.y > -34 && up === 0 ? dt * 9 : 0)));
      },
      eye(rig, cam, yaw, pitch) {
        rig.position.copy(pos);
        cam.position.set(0, 0, 0);
        cam.rotation.set(pitch - 0.02, h + yaw, side_(h), "YXZ");
      },
    };
    const side_ = (turn) => turn * 0.22;
    return {
      vehicles: [flight],
      update(dt, now) {
        haze.forEach((sprite, i) => (sprite.position.x += Math.sin(now * 0.12 + i) * dt * 1.4));
      },
    };
  },
};

// where the middle of the great canyon lies, going away from the rim
function gorge(z) {
  return (noise(z / 190, 1.7) - 0.5) * 120 * smooth(-z, 40, 260);
}

// one dust devil: the column is a tapered tube whose dust is painted by turning noise, thin at its edges; soft puffs whirl round its foot
function devil(scene, x0, z, tall, wide, k, phone) {
  const uniforms = { uTime: { value: k * 11 }, uTall: { value: tall }, uWide: { value: wide }, uLight: { value: 1 }, uColour: { value: new THREE.Color(0xd9ac8c) } };
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, phone ? 32 : 56, phone ? 32 : 56, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime, uTall, uWide; varying vec3 vRound, vNormalW, vEye; varying float vUp;
      void main() {
        float up = position.y, r = uWide * (0.3 + 0.7 * pow(up, 1.5));
        vec3 p = vec3(position.x * r, up * uTall, position.z * r);
        p.x += uWide * (up * up * 1.8 + sin(up * 5.0 - uTime * 0.9) * 0.35 * up);
        p.z += uWide * sin(up * 3.3 + uTime * 0.6) * 0.3 * up;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vUp = up; vRound = vec3(position.x, up, position.z);
        vNormalW = normalize(vec3(position.x, 0.0, position.z)); vEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform float uTime, uTall, uLight; uniform vec3 uColour; varying vec3 vRound, vNormalW, vEye; varying float vUp;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        float a = atan(vRound.x, vRound.z) + vUp * 7.0 - uTime * 2.4;
        vec3 q = vec3(cos(a) * 1.7, sin(a) * 1.7, vUp * uTall * 0.22 - uTime * 0.8);
        float dust = noise(q) * 0.55 + noise(q * 2.3) * 0.3 + noise(q * 5.1) * 0.15;
        float thick = pow(abs(dot(normalize(vEye * vec3(1,0,1)), vNormalW)), 1.7);
        float alpha = thick * (0.35 + smoothstep(0.3, 0.75, dust)) * smoothstep(0.0, 0.05, vUp) * (1.0 - smoothstep(0.45, 1.0, vUp + (dust - 0.5) * 0.3)) * 0.62;
        gl_FragColor = vec4(uColour * uLight * (0.7 + 0.6 * dust), alpha);
        #include <colorspace_fragment>
      }`,
  }));
  column.frustumCulled = false;
  const n = phone ? 90 : 180, at = new Float32Array(n * 3), shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3));
  const soft = glow(1, [[0, "rgba(255,255,255,0.8)"], [0.5, "rgba(255,255,255,0.3)"], [1, "rgba(255,255,255,0)"]]).material.map;
  const skirt = new THREE.Points(shape, new THREE.PointsMaterial({ color: 0xc69a7c, map: soft, size: wide * 1.1, transparent: true, opacity: 0.16, depthWrite: false }));
  skirt.frustumCulled = false;
  scene.add(column, skirt);
  return {
    light(v) {
      uniforms.uLight.value = v;
      skirt.material.color.set(0xc69a7c).multiplyScalar(v);
    },
    move(now, height) {
      const x = x0 + Math.sin(now * 0.07 + k * 3) * 22, foot = height(x, z);
      uniforms.uTime.value = now + k * 11;
      column.position.set(x, foot - 0.3, z);
      for (let i = 0; i < n; i++) {
        const t = (i / n + now * 0.11) % 1, r = wide * (0.3 + t * 1.6), turn = i * 2.39996 + now * (2.6 - t * 1.6);
        at.set([x + Math.cos(turn) * r, foot + 0.2 + t * t * wide * 1.2, z + Math.sin(turn) * r], i * 3);
      }
      shape.attributes.position.needsUpdate = true;
    },
  };
}

export const marsevening = {
  id: "marsevening", gravity: 3.72, speed: 2.6, reach: 45, pitch: 0.05, look: V(0, 2, -12),
  spots: [[0, -6, 3], [-9, -9, 3.5], [9, -9, 3.5]],
  height: heightOf({ seed: 101, rough: 0.45, bumps: 90, hills: 13, radius: 3389500 }),
  text: {
    de: { title: "Mars: blauer Sonnenuntergang", landing: "Landung am Abend.", note: "Mit dem Regler „Sonne“ kannst du den Abend selbst laufen lassen.", jumped: "Etwa 1,2 m hoch.", time: "Sonne",
      spots: [["Blau statt rot", "Der feine Staub in der Luft lässt blaues Licht gerade durch, direkt um die Sonne herum."], ["Kleine Sonne", "Mars ist weiter weg: die Sonne ist nur etwa zwei Drittel so breit wie bei uns."], ["Kalte Nacht", "Nach Sonnenuntergang fällt die Temperatur schnell auf −70 °C und tiefer."]] },
    en: { title: "Mars: blue sunset", landing: "Landing in the evening.", note: "With the “Sun” slider you can run the evening yourself.", jumped: "About 1.2 m high.", time: "Sun",
      spots: [["Blue, not red", "The fine dust in the air lets blue light straight through, right round the Sun."], ["A small Sun", "Mars is farther out: the Sun looks only about two thirds as wide as at home."], ["A cold night", "After sunset the temperature drops fast to −70 °C and lower."]] },
  },
  build(ctx) {
    const sun = V(0, 0.16, -1).normalize();
    const sky = airSky({ low: 0x8a6458, mid: 0x6e5258, top: 0x2a2230, halo: 0x5f9fe0, sun, tight: 9, disc: 0.0032 });
    const a = place(ctx, MARS(sun, { sky, fog: [0x7a5a54, 0.0042], fill: [0x9a7a80, 0x402418, 0.9], sunLight: [0xc8d8ff, 1.5] }));
    const { scene, height, lang } = ctx;
    const word = lang === "de";
    const blue = glow(1, [[0, "rgba(215,235,255,0.95)"], [0.12, "rgba(120,180,255,0.55)"], [0.45, "rgba(70,130,230,0.14)"], [1, "rgba(60,100,200,0)"]]);
    blue.material.fog = false;
    blue.scale.setScalar(330);
    scene.add(blue);
    const earth = new THREE.Group(), home = glow(9, [[0, "rgba(255,255,255,1)"], [0.14, "rgba(150,195,255,0.9)"], [1, "rgba(120,170,255,0)"]]);
    home.material.fog = false;
    earth.add(home);
    earth.position.set(-0.2, 0.3, -0.93).multiplyScalar(420);
    scene.add(earth);
    const homeTag = tag(earth, word ? "Erde: unser Abendstern" : "Earth: our evening star", V(0, -13, 0), 8);
    homeTag.material.fog = false;
    // Phobos is small, irregular, and crosses the sky from west to east in a few hours
    const moon = new THREE.Mesh(crease(new THREE.IcosahedronGeometry(3.4, 6)), new THREE.MeshStandardMaterial({ color: 0x8a7a6c, roughness: 1, fog: false, emissive: 0x2a201c }));
    moon.scale.set(1.3, 1, 0.9);
    scene.add(moon);
    const moonTag = tag(scene, "Phobos", V(0, 0, 0), 7);
    moonTag.material.fog = false;
    // dust devils walking across the plain: a soft, turning column of dust, narrow at the foot and leaning, with a skirt of whirled-up dust
    const devils = [[-34, -60, 17, 2.6], [42, -95, 27, 3.8], [24, 48, 21, 3.1], [-52, 30, 15, 2.3], [-6, 92, 30, 4.2],
      // and more of them far off in the plain
      [-105, -175, 44, 5], [28, -215, 60, 6.5], [135, -160, 38, 4.4], [-190, -90, 50, 5.5], [88, -260, 34, 4], [-30, -300, 70, 7], [190, 60, 48, 5], [-150, 150, 40, 4.6]].map(([x, z, tall, wide], k) => devil(scene, x, z, tall, wide, k, ctx.phone));
    rover(scene, height, -5.5, -17, 2.3);
    a.done();
    // the stars come out little by little, laid over the dimming sky
    const night = ctx.stars ?? stars(1200);
    night.children.forEach((o) => Object.assign(o.material, { transparent: true, blending: THREE.AdditiveBlending, needsUpdate: true }));
    ctx.scene.add(night);
    let v = 0.25, auto = true;
    const apply = () => {
      const y = 0.22 - v * 0.34;
      sun.set(0, y, -1).normalize();
      sky.material.uniforms.uSun.value.copy(sun);
      a.light.position.copy(sun).multiplyScalar(90);
      const day = smooth(y, -0.1, 0.12);
      a.light.intensity = 1.5 * smooth(y, -0.02, 0.1);
      ctx.renderer.toneMappingExposure = 0.45 + 0.6 * day;
      const dark = 1 - smooth(y, -0.11, 0.03);
      night.visible = dark > 0.01;
      night.children.forEach((o) => (o.material.opacity = dark));
      for (const d of devils) d.light(0.28 + 0.72 * day);
      blue.position.copy(sun).multiplyScalar(600);
      blue.material.opacity = smooth(y, -0.14, 0.02) * (1 - smooth(y, 0.1, 0.26) * 0.55);
      earth.visible = y < 0.14;
      ctx.slider.value = String(v * 1000);
    };
    apply();
    return {
      bloom: [0.9, 0.75, 0.6],
      update(dt, now) {
        if (auto && v < 0.95) (v = Math.min(0.95, v + dt / 80)), apply();
        const cross = ((now * 0.012 + 0.35) % 1) * 2 - 1;
        moon.position.set(cross * 230, 190 - cross * cross * 60, -390);
        moon.rotation.set(now * 0.02, 0.6, 0.3);
        moonTag.position.copy(moon.position).y -= 11;
        for (const d of devils) d.move(now, height);
      },
      time(value) {
        auto = false;
        v = value;
        apply();
      },
    };
  },
};

// MMX, the Japanese probe to the moons of Mars: the body in gold foil, two long wings of solar cells, the great dish, four legs to land with
function mmxProbe() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.box(2.0, 1.7, 1.8, m.gold, [0, 0, 0]);
  p.box(1.7, 0.7, 1.5, m.foil, [0, -1.15, 0]);
  p.box(2.06, 0.06, 1.86, m.white, [0, 0.88, 0]);
  for (const s of [-1, 1]) {
    p.rod([s * 1.0, 0.2, 0], [s * 1.6, 0.2, 0], 0.07, m.metal);
    for (let k = 0; k < 3; k++) p.box(1.05, 1.5, 0.05, m.panel, [s * (2.15 + k * 1.12), 0.2, 0]);
    for (const z of [-1, 1]) {
      p.rod([s * 0.85, -1.3, z * 0.7], [s * 1.75, -2.35, z * 1.4], 0.05, m.metal);
      p.cyl(0.2, 0.24, 0.08, m.metal, [s * 1.75, -2.38, z * 1.4]);
    }
  }
  p.add(new THREE.SphereGeometry(0.85, 48, 16, 0, 6.2832, 0, 0.8), m.white, [0, 1.95, 0], [Math.PI, 0, 0]);
  p.rod([0, 0.9, 0], [0, 1.25, 0], 0.08, m.metal);
  p.box(0.35, 0.3, 0.5, m.dark, [-0.5, 0.15, 1.05]);
  p.cyl(0.14, 0.17, 0.35, m.dark, [0.45, 0.15, 1.05], [Math.PI / 2, 0, 0]);
  p.cyl(0.18, 0.34, 0.45, m.metal, [0, -1.72, 0]);
  return g;
}

const phobosAcross = (x, z) => x * 0.82 + z * 0.57 + noise(x / 25, z / 25) * 5;

export const phobos = {
  id: "phobos", gravity: 0.0057, simGravity: 0.05, push: 0.8, speed: 1.6, reach: 40, pitch: 0.2, look: V(0, 7, -20),
  spots: [[0, -6, 3], [-10, -9, 3.5], [9, -12, 4], [-8, 7, 3], [-20, -27, 4], [9, -17, 4]],
  // by the rim of Stickney one looks down into it; then up at the Japanese probe
  tourShots: { 4: { x: -18, z: -24, yaw: 0.62, pitch: -0.2, fov: 74 }, 5: { x: 1, z: -4, yaw: -0.55, pitch: 0.3, fov: 70 } },
  height: heightOf({ seed: 111, rough: 0.8, bumps: 260, radius: 11000, craters: [[14, -28, 10, 2.6], [-44, -58, 30, 15]], shape: (x, z, h) => {
    // the long parallel grooves that cross the whole moon
    const c = Math.cos(phobosAcross(x, z) * 0.45), open = smooth(Math.hypot(x, z), 5, 14);
    // shallow, soft troughs, filled with dust, with a low lip on either side
    return h + (-smooth(c, 0.2, 1) * 1.1 + Math.max(0, 1 - Math.abs(c - 0.25) / 0.45) * 0.12) * open;
  } }),
  text: {
    de: { title: "Phobos, Mond des Mars", landing: "Landung auf dem größeren Marsmond. Sieh nach oben: dort hängt der Mars.", note: "Mars ist von hier 42° breit, so groß, wie er wirklich erscheint.", jumped: "In echt würdest du mit einem normalen Sprung fast 800 m hoch fliegen. Hier nur gebremst.",
      spots: [["Der Mars", "Er ist rund 80-mal so breit wie unser Mond am Himmel und geht hier nie unter."], ["Staubiger Brocken", "Phobos ist nur etwa 22 km groß und dunkel, voll von feinem Staub."], ["Er stürzt", "Phobos kommt dem Mars langsam näher. In etwa 50 Millionen Jahren wird er zerreißen."], ["Stickney", "Der größte Krater von Phobos misst 9 km, fast halb so viel wie der ganze Mond. Japans Sonde MMX soll eine Probe von hier zur Erde bringen."], ["Krater Stickney", "9 km breit, fast halb so groß wie Phobos selbst. Der Einschlag hätte den Mond beinahe zerrissen."], ["Japanische Sonde MMX", "Sie startete am 20. Oktober 2026 und soll 2027 den Mars erreichen. Hier siehst du, wie sie ankommen wird. Sie soll Staub von Phobos zur Erde bringen, 2031."]] },
    en: { title: "Phobos, moon of Mars", landing: "Landing on the larger moon of Mars. Look up: there hangs Mars.", note: "From here Mars is 42° across, as large as it really looks.", jumped: "In reality a normal jump would carry you almost 800 m up. Here it is slowed.",
      spots: [["Mars", "It is about 80 times as wide as our Moon in the sky, and here it never sets."], ["A dusty lump", "Phobos is only about 22 km across and dark, full of fine dust."], ["It is falling", "Phobos slowly comes closer to Mars. In about 50 million years it will break apart."], ["Stickney", "The largest crater on Phobos measures 9 km, almost half the whole moon. Japan's probe MMX is meant to bring a sample to Earth."], ["Stickney crater", "9 km wide, almost half the size of Phobos itself. The impact nearly tore the moon apart."], ["The Japanese probe MMX", "It was launched on 20 October 2026 and should reach Mars in 2027. Here you see how it will arrive. It is meant to bring dust from Phobos to the Earth, in 2031."]] },
  },
  build(ctx) {
    const sun = V(-0.93, 0.34, -0.16).normalize();
    const a = place(ctx, {
      sun, fill: [0xd08060, 0x3a3432, 0.75], sunLight: [0xfff0e0, 3.2], tint: (x, z) => { const k = 1 - smooth(Math.cos(phobosAcross(x, z) * 0.45), 0.5, 0.95) * 0.5 * smooth(Math.hypot(x, z), 5, 14); return [k, k, k]; }, maps: { base: [100, 88, 78], spread: 30, stones: 500, pits: 340, seed: 121 }, rocks: 0x706258, mirror: [0x4a2010, 0x4a4038],
    });
    ctx.scene.add(stars(ctx.phone ? 2000 : 3500), sunDisc(sun, 0.35));
    const mars = skyBody("mars_2k.jpg", V(0.05, 0.43, -0.9).normalize(), 42);
    Object.assign(mars.material, { emissive: new THREE.Color(0x555555), emissiveMap: mars.material.map });
    mars.rotation.set(0.4, -1.2, 0);
    ctx.scene.add(mars);
    const { scene, height, lang } = ctx;
    const word = lang === "de";
    const flare = glow(260, [[0, "rgba(255,250,235,0.85)"], [0.08, "rgba(255,230,190,0.35)"], [0.4, "rgba(255,190,130,0.06)"], [1, "rgba(0,0,0,0)"]]);
    flare.position.copy(sun).multiplyScalar(880);
    scene.add(flare);
    // the thin air of Mars, lit where the Sun grazes it
    const radius = mars.geometry.parameters.radius;
    const air = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.035, 96, 64), new THREE.ShaderMaterial({
      uniforms: { uSun: { value: sun } },
      vertexShader: "varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform vec3 uSun; varying vec3 vN, vW;
        void main() {
          float rim = pow(max(1.0 - abs(dot(normalize(cameraPosition - vW), vN)), 0.0), 3.0);
          float lit = smoothstep(-0.25, 0.5, dot(vN, uSun));
          gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.2), vec3(0.95, 0.7, 0.6), lit) * 1.6, rim * (0.12 + lit) * 0.9);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    air.position.copy(mars.position);
    scene.add(air);
    mars.material.emissive.setHex(0x1c1c1c);
    // the monolith: a broken boulder stuck askew in the dust, wide at the foot, with ledges, cleft faces and fallen pieces round it
    const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, flatShading: false });
    const boulder = (seed, detail) => {
      const shape = new THREE.IcosahedronGeometry(1, detail), at = shape.attributes.position, p = V(0, 0, 0), colour = new Float32Array(at.count * 3);
      const flats = Array.from({ length: 11 }, (_, k) => V(Math.sin(k * 2.4 + seed), Math.cos(k * 1.7 + seed * 2) * 0.8, Math.sin(k * 4.1 + seed * 3)).normalize());
      const c = new THREE.Color();
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        // cut flat faces off the ball: that is what makes it broken rock
        flats.forEach((n, k) => {
          const over = p.dot(n) - (0.72 + (k % 4) * 0.06);
          if (over > 0) p.addScaledVector(n, -over);
        });
        const big = noise(p.x * 2.1 + seed, p.y * 1.3 + p.z * 2.1), mid = noise(p.z * 6 + p.y * 2, p.x * 6 - p.y * 3 + seed), small = noise(p.x * 19 + p.y * 11, p.z * 19 - p.y * 13);
        const ledge = Math.abs(((p.y * 4.2 + big * 2) % 1) - 0.5);
        p.multiplyScalar(0.72 + big * 0.42 + mid * 0.13 + small * 0.045 + ledge * 0.07);
        const tone = 0.55 + mid * 0.5 + small * 0.35 - ledge * 0.22;
        c.setRGB(0.42 * tone, 0.36 * tone, 0.31 * tone, THREE.SRGBColorSpace).toArray(colour, i * 3);
        at.setXYZ(i, p.x, p.y, p.z);
      }
      shape.setAttribute("color", new THREE.BufferAttribute(colour, 3));
      return crease(shape);
    };
    const stone = new THREE.Mesh(boulder(3, ctx.phone ? 24 : 40), rock);
    const tall = stone.geometry.attributes.position;
    for (let i = 0; i < tall.count; i++) {
      const y = tall.getY(i), taper = 1.25 - 0.5 * Math.min(1, Math.max(0, (y + 0.4) / 1.5));
      tall.setX(i, tall.getX(i) * taper);
      tall.setZ(i, tall.getZ(i) * taper);
    }
    stone.geometry.computeVertexNormals();
    stone.scale.set(2.5, 4.9, 2.1);
    stone.position.set(-9, height(-9, -26) + 2.9, -26);
    stone.rotation.set(0.1, 0.4, -0.16);
    stone.castShadow = stone.receiveShadow = true;
    scene.add(stone);
    [[-12.4, -24.6, 1.1], [-6.2, -24.2, 0.75], [-10.8, -23, 0.45], [-6.8, -27.8, 1.3], [-13.2, -27, 0.55], [-7.9, -22.4, 0.3]].forEach(([x, z, r], i) => {
      const piece = new THREE.Mesh(boulder(i + 9, 10), rock);
      piece.scale.set(r, r * 0.7, r * 0.85);
      piece.position.set(x, height(x, z) + r * 0.12, z);
      piece.rotation.set(i, i * 2.1, i * 0.7);
      piece.castShadow = piece.receiveShadow = true;
      scene.add(piece);
    });
    tag(scene, word ? "Der Phobos-Monolith, etwa 90 m" : "The Phobos monolith, about 90 m", V(-9, height(-9, -26) + 10, -26), 1.2);
    tag(scene, word ? "Krater Stickney: 9 km" : "Stickney crater: 9 km", V(-44, height(-44, -34) + 7, -52), 3.6);
    // a sign over one of the grooves
    let gx = 6;
    for (let i = 0; i < 40; i++) gx -= Math.sin(phobosAcross(gx, -17) * 0.45) * -0.5;
    tag(scene, word ? "Rillen: bis etwa 30 m tief" : "Grooves: up to about 30 m deep", V(gx, height(gx, -17) + 3.2, -17), 0.8);
    const mmx = mmxProbe();
    scene.add(mmx);
    const name = tag(scene, word ? "MMX (Japan), Ankunft 2027" : "MMX (Japan), arriving 2027", V(12, 14, -21), 1.1);
    a.done();
    return {
      bloom: [0.7, 0.6, 0.72],
      update(dt, now) {
        mars.rotation.y += dt * 0.012;
        mmx.position.set(12 + Math.sin(now * 0.11) * 3, height(12, -21) + 7.5 + Math.sin(now * 0.4) * 0.3, -21 + Math.cos(now * 0.11) * 2);
        mmx.rotation.set(0.05, -0.5 + Math.sin(now * 0.09) * 0.35, 0);
        name.position.copy(mmx.position).add(V(0, 3.4, 0));
      },
    };
  },
};
