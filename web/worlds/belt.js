// The asteroid belt: flying through it, the great mountain of Vesta, the bright salt of Occator and the ice volcano Ahuna Mons on Ceres.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, mirror, glow, crease } from "./kit.js";
import { tag, dawnProbe } from "./extras.js";
import { hero } from "./asteroids.js";

export function airless(ctx, o) {
  const { renderer, scene, phone, height } = ctx;
  const sun = o.sun.clone().normalize();
  scene.add(stars(phone ? 2500 : 4500), sunDisc(sun, o.sunSize));
  // the hard glare of a Sun with no air round it
  const flare = glow(170, [[0, "rgba(255,250,235,0.85)"], [0.1, "rgba(220,232,255,0.3)"], [0.45, "rgba(150,180,255,0.05)"], [1, "rgba(0,0,0,0)"]]);
  flare.position.copy(sun).multiplyScalar(880);
  const streak = glow(1, [[0, "rgba(255,248,230,0.7)"], [1, "rgba(0,0,0,0)"]]);
  streak.scale.set(420, 3.5, 1);
  streak.position.copy(flare.position);
  scene.add(flare, streak);
  scene.add(new THREE.HemisphereLight(0x8a93a8, 0x46423c, o.fill ?? 0.75));
  sunLight(scene, sun, 0xfff6ea, o.light ?? 3, phone);
  const maps = surfaceMaps(o.maps, 280, phone ? 512 : 1024);
  scene.add(ground(height, maps, o.tint, phone));
  const rock = surfaceMaps({ ...o.maps, stones: 250, pits: 40 }, 1, 512);
  const common = { color: o.rocks, maps: rock, sharp: true };
  scene.add(stones(height, { ...common, count: phone ? 800 : 1600, fine: !phone, near: 1.4, far: 30, small: 0.02, big: 0.14, seed: 4 }));
  scene.add(stones(height, { ...common, count: phone ? 150 : 300, near: 7, far: 90, small: 0.12, big: 0.9, seed: 9 }));
  scene.add(stones(height, { ...common, count: phone ? 700 : 1500, near: 40, far: 210, spread: 0.9, small: 0.35, big: 2.8, seed: 15 })); // and on into the distance
  return { sun, done: () => mirror(renderer, scene, 0x05070d, 0x5a564e, sun) };
}

// one rock of the belt, cratered and uneven
function rock(random, detail, maps, look, seed) {
  const shape = new THREE.IcosahedronGeometry(1, detail);
  const at = shape.attributes.position, v = new THREE.Vector3(), colours = new Float32Array(at.count * 3);
  const craters = Array.from({ length: 46 }, () => [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.05 + random() ** 3 * 0.55]);
  for (let i = 0; i < 170; i++) craters.push([V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.02 + random() ** 2 * 0.07]);
  const radius = (v) => {
    let r = 1 + (noise(v.x * 1.7 + seed * 5, v.y * 1.7 + v.z) - 0.5) * 0.55 + (noise(v.z * 5 + seed, v.x * 5 - v.y * 4) - 0.5) * 0.14 + (noise(v.y * 17 + seed, v.z * 17 + v.x * 11) - 0.5) * 0.045;
    let tone = 0.82 + noise(v.x * 6 + seed, v.y * 6 + v.z * 3) * 0.4;
    for (const [c, size] of craters) {
      const near = v.distanceToSquared(c);
      if (near >= 2.56 * size * size) continue;
      const d = Math.sqrt(near) / size;
      (r += (d < 1 ? (d * d - 1) * size * 0.34 : 0) + size * 0.11 * Math.exp(-(((d - 1) / 0.22) ** 2))), d < 1 && (tone -= (1 - d) * 0.14);
    }
    return [r, tone];
  };
  for (let k = 0; k < at.count; k++) {
    v.fromBufferAttribute(at, k).normalize();
    const [r, tone] = radius(v);
    at.setXYZ(k, v.x * r, v.y * r, v.z * r);
    colours.set([tone, tone, tone], k * 3);
  }
  crease(shape, 0.5);
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const material = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, normalScale: new THREE.Vector2(1.8, 1.8), vertexColors: true, ...look });
  const mesh = new THREE.Mesh(shape, material);
  // boulders lying on it, most of them small
  const lump = new THREE.IcosahedronGeometry(1, 4), p = lump.attributes.position;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const s = 0.7 + noise(v.x * 2 + seed, v.y * 2 + v.z * 1.4) * 0.6;
    p.setXYZ(i, v.x * s, v.y * s * 0.8, v.z * s);
  }
  crease(lump);
  const loose = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ map: maps.map, color: new THREE.Color(look.color).multiplyScalar(0.55), roughness: 1, metalness: 0 }), detail > 80 ? 1400 : 600);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < loose.count; i++) {
    v.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    const size = 0.003 + random() ** 6 * 0.018;
    q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6));
    m.compose(v.clone().multiplyScalar(radius(v)[0]), q, V(size, size * 0.8, size));
    loose.setMatrixAt(i, m);
  }
  mesh.add(loose);
  return mesh;
}

export const beltflight = {
  id: "beltflight", watch: true, period: 48,
  text: {
    de: { title: "Durch den Asteroidengürtel", story: [[0, "Aus der Dunkelheit", "Still und dunkel ist es hier. Die Sonne ist fern und klein. Vor uns wächst ein Schatten."], [12, "Alte Narben", "Im Licht unseres Scheinwerfers: Krater aus Milliarden Jahren, die noch niemand aus der Nähe sah."], [24, "Die Welt aus Metall", "Psyche, rund 220 km groß, besteht wohl zu einem großen Teil aus Metall. Eine NASA-Sonde soll 2029 dort ankommen."], [36, "Die große Leere", "Im Film muss man ausweichen. Wirklich liegen große Brocken im Schnitt eine Million Kilometer auseinander."]] },
    en: { title: "Through the asteroid belt", story: [[0, "Out of the dark", "It is silent and dark here. The Sun is far and small. Ahead a shadow grows."], [12, "Old scars", "In the beam of our lamp: craters billions of years old that no one has seen from close by."], [24, "The metal world", "Psyche, about 220 km across, is probably made largely of metal. A NASA probe is due there in 2029."], [36, "The great emptiness", "In films one has to dodge. In reality larger rocks are a million kilometres apart on average."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const word = lang === "de";
    const sun = V(0.34, 0.16, -0.93).normalize();
    scene.add(stars(phone ? 3500 : 6000), sunDisc(sun, 0.22));
    const flare = glow(300, [[0, "rgba(255,245,225,0.95)"], [0.08, "rgba(255,215,160,0.4)"], [0.35, "rgba(150,170,255,0.08)"], [1, "rgba(0,0,0,0)"]]);
    flare.position.copy(sun).multiplyScalar(880);
    scene.add(flare);
    scene.add(new THREE.HemisphereLight(0x46506a, 0x241a16, 0.3));
    const light = new THREE.DirectionalLight(0xfff2e4, 6.5);
    light.position.set(0.82, 0.3, -0.48).multiplyScalar(100); // a little further round than the disc, so that the edge shows
    const cold = new THREE.DirectionalLight(0x7a88a8, 0.3); // a breath of light on the dark side, so that it has a shape
    cold.position.set(-0.8, 0.1, 0.5);
    scene.add(cold);
    const lamp = new THREE.SpotLight(0xd0e2ff, 0, 0, 0.5, 0.75, 0);
    scene.add(light, lamp, lamp.target);
    const random = rand(19);
    const stony = surfaceMaps({ base: [128, 112, 98], spread: 40, stones: 800, pits: 220, regolith: 1600, seed: 133 }, 9, phone ? 512 : 1024);
    const metal = surfaceMaps({ base: [150, 142, 132], spread: 34, stones: 300, pits: 200, cracks: 70, seed: 139 }, 4, 1024);
    const big = rock(random, phone ? 70 : 120, stony, { color: 0xa29a90, roughness: 0.95 }, 1);
    big.scale.set(34, 27, 30);
    big.position.set(0, 0, -150);
    const psyche = rock(random, phone ? 60 : 90, metal, { color: 0xc4bab0, roughness: 0.55, metalness: 0.45 }, 4);
    psyche.scale.set(30, 25, 21);
    psyche.position.set(600, 0, -160);
    const pair = hero(phone); // two lumps grown together
    pair.scale.setScalar(9);
    pair.position.set(-62, -14, -235);
    scene.add(big, psyche, pair);
    mirror(renderer, scene, 0x0a1024, 0x402c1c, sun);
    const earth = glow(5, [[0, "rgba(220,235,255,1)"], [0.2, "rgba(100,150,255,0.8)"], [1, "rgba(0,0,0,0)"]]);
    earth.position.set(600 - 160, 40, 320);
    scene.add(earth);
    const name = tag(scene, "Psyche", V(600, 36, -160), 5);
    const home = tag(scene, word ? "Erde" : "Earth", V(600 - 160, 30, 320), 9);
    const aim = V(0, 0, 0);
    return {
      bloom: [0.75, 0.65, 0.7],
      watch(now, cam) {
        big.rotation.y = now * 0.035;
        psyche.rotation.y = 0.6 + now * 0.06;
        pair.rotation.set(0.3, now * 0.09, 0.2);
        const t = now % 48;
        let beamOn = 0;
        if (t < 12) {
          // towards the shadow, the Sun peering over its edge
          const k = smooth(t, 0, 12);
          cam.position.set(-6 - k * 4, -2 - k * 3, 30 - k * 98);
          aim.set(4 - k * 4, 3 - k * 3, -150);
        } else if (t < 24) {
          // round to the lit side and close over the craters
          const k = (t - 12) / 12, a = -0.9 + k * 1.5, far = 82 - 20 * Math.sin(k * Math.PI);
          cam.position.set(Math.sin(a) * far, -12 + k * 20, -150 + Math.cos(a) * far);
          aim.set(Math.sin(a + 0.5) * 22, -4 + k * 8, -150 + Math.cos(a + 0.5) * 22);
          beamOn = smooth(t, 12, 14) * (1 - smooth(t, 22, 24));
        } else if (t < 36) {
          const k = (t - 24) / 12, a = -1.15 + k * 1.3;
          cam.position.set(600 + Math.sin(a) * (88 - k * 26), 16 - k * 22, -160 + Math.cos(a) * (88 - k * 26));
          aim.set(600, 0, -160);
          beamOn = 0.5;
        } else {
          // away, and back towards home: nothing for a very long way
          const k = smooth(t, 36, 48);
          cam.position.set(600 + 18 * k, 4 + k * 10, -90 + k * 120);
          aim.set(600, 0, -160).lerp(V(600 - 160, 26, 320), smooth(t, 40, 45));
        }
        cam.lookAt(aim);
        lamp.position.set(1, 0.4, 0).applyQuaternion(cam.quaternion).multiplyScalar(55).add(cam.position); // (from the side: it throws the craters into relief)
        lamp.target.position.copy(aim);
        lamp.intensity = beamOn * 11;
        name.visible = t >= 24 && t < 36;
        home.visible = earth.visible = t >= 40;
      },
    };
  },
};

export const vesta = {
  place: { de: "Rheasilvia-Becken", en: "Rheasilvia basin" },
  id: "vesta", gravity: 0.25, speed: 2, reach: 45, pitch: 0.12, look: V(0, 12, -100),
  spots: [[0, -7, 3], [-10, -12, 4], [11, -14, 4]],
  // the central peak of Rheasilvia stands on the horizon (drawn smaller and nearer than it is)
  height: heightOf({ seed: 141, rough: 0.7, bumps: 340, hills: 8, radius: 262000, shape: (x, z, h) => {
    const d = Math.hypot(x, z + 260);
    const up = Math.max(0, 1 - d / 190);
    return h + up ** 1.7 * 120 * (1 + (noise(x / 22, z / 22) - 0.5) * 0.35) + (d < 190 ? (noise(x / 8, z / 8) - 0.5) * 5 * up : 0) + (x * x + z * z) / (2 * 262000) * up;
  } }),
  text: {
    de: { title: "Vesta: der Berg im Südkrater", landing: "Landung auf dem zweitschwersten Körper des Gürtels, im riesigen Krater Rheasilvia.", note: "Der Berg vorn ist etwa 20 km hoch. Er ist hier verkleinert gezeigt.", jumped: "Rund 18 m hoch und fast eine halbe Minute in der Luft.",
      spots: [["Zentralberg", "Er türmte sich beim Einschlag auf, wie ein Tropfen, der ins Wasser fällt. Er ist über doppelt so hoch wie der Everest."], ["Ein Riesentreffer", "Der Krater ist rund 500 km breit, fast so breit wie Vesta selbst."], ["Steine auf der Erde", "Trümmer dieses Einschlags sind als Meteoriten bei uns gelandet."]] },
    en: { title: "Vesta: the mountain in the southern crater", landing: "Landing on the second heaviest body of the belt, inside the huge crater Rheasilvia.", note: "The mountain ahead is about 20 km high. It is shown smaller here.", jumped: "About 18 m high and nearly half a minute in the air.",
      spots: [["Central peak", "It rose in the impact, like a drop falling into water. It is over twice as high as Everest."], ["A giant hit", "The crater is about 500 km wide, almost as wide as Vesta itself."], ["Stones on the Earth", "Rubble from this impact has landed here as meteorites."]] },
  },
  build(ctx) {
    const a = airless(ctx, { sun: V(0.9, 0.32, -0.12), sunSize: 0.4, light: 4.4, fill: 0.5, maps: { base: [126, 116, 102], spread: 40, stones: 800, pits: 330, regolith: 900, seed: 151 }, rocks: 0x8a7e6e });
    const dawn = dawn_(ctx, V(-10.5, 27, -30), 0.85, ctx.lang === "de" ? "Sonde Dawn: bei Vesta 2011 bis 2012" : "The probe Dawn: at Vesta 2011 to 2012", 1.5);
    let summit = 0;
    for (let x = -30; x <= 30; x += 3) for (let z = -285; z <= -235; z += 3) summit = Math.max(summit, ctx.height(x, z));
    tag(ctx.scene, ctx.lang === "de" ? "Zentralberg: etwa 20 km" : "Central peak: about 20 km", V(0, summit + 16, -260), 7);
    a.done();
    return dawn;
  },
};

export const occator = {
  place: { de: "Occator-Krater", en: "Occator crater" },
  id: "occator", gravity: 0.28, speed: 2, reach: 55, pitch: -0.08, look: V(0, 0, -25),
  spots: [[0, -7, 3], [-9, -30, 7], [14, -12, 4], [8, 6, 3]],
  height: heightOf({ seed: 161, rough: 0.4, bumps: 240, hills: 26, radius: 470000 }),
  tintAt: null,
  text: {
    de: { title: "Ceres: die hellen Flecken", landing: "Landung im Krater Occator, 92 km breit, auf dem größten Körper des Gürtels.", note: "Aus der Ferne leuchteten die Flecken wie Lampen.", jumped: "Etwa 16 m hoch und rund 20 Sekunden in der Luft.",
      spots: [["Heller Boden", "Die Sonde Dawn fand 2015 bis 2018 hier vor allem Natriumcarbonat, eine Art Soda."], ["Salzwasser von unten", "Sole stieg aus der Tiefe auf. Das Wasser verdampfte, das Salz blieb."], ["Zwergplanet", "Ceres ist rund 940 km groß und besteht zu einem großen Teil aus Wassereis."], ["Ein junger Krater", "Occator ist nur rund 20 Millionen Jahre alt. Ein Teil der hellen Salze kam erst vor wenigen Millionen Jahren nach oben."]] },
    en: { title: "Ceres: the bright spots", landing: "Landing in Occator crater, 92 km wide, on the largest body of the belt.", note: "From afar the spots shone like lamps.", jumped: "About 16 m high and some 20 seconds in the air.",
      spots: [["Bright ground", "From 2015 to 2018 the Dawn probe found mostly sodium carbonate here, a kind of soda."], ["Brine from below", "Salt water rose from the depth. The water vanished, the salt stayed."], ["Dwarf planet", "Ceres is about 940 km across and made to a large part of water ice."], ["A young crater", "Occator is only about 20 million years old. Some of the bright salt came up just a few million years ago."]] },
  },
  build(ctx) {
    // patches of salt ahead, with ragged edges and streaks running out of them
    const spots = [[-55, -112, 13], [42, -128, 16], [-12, -155, 10], [78, -104, 9], [-105, -170, 19], [16, -96, 7], [-8, -32, 11], [6, -40, 6], [-20, -44, 5], [2, -24, 2.5], [3.5, -13, 3.2], [13, -26, 4], [-13, -19, 2.4], [22, -48, 8], [-36, -66, 10], [10, -64, 6], [-4, -56, 4], [17, -17, 2], [-6, -11, 1.3], [32, -34, 3.5], [-26, -28, 3], [40, -75, 9], [-14, -90, 8], [6, -8, 0.9]];
    const salt = (x, z) => {
      let s = 0;
      for (const [cx, cz, r] of spots) {
        const d = Math.hypot(x - cx, z - cz) / r + (noise(x / 2.4, z / 2.4) - 0.5) * 0.9 + (noise(x / 0.7, z / 0.7) - 0.5) * 0.25;
        s = Math.max(s, 1 - smooth(d, 0.55, 1.15));
      }
      return s;
    };
    const a = airless(ctx, { sun: V(-0.4, 0.42, -0.81), sunSize: 0.34, light: 3.4, maps: { base: [112, 108, 104], spread: 30, stones: 700, pits: 300, cracks: 30, seed: 171 }, rocks: 0x716c68,
      tint: (x, z) => {
        const s = salt(x, z);
        return [1 + s * 3.4, 1 + s * 3.5, 1 + s * 3.6];
      } });
    const { scene, height, phone, lang } = ctx;
    // the salt: a crust of small white crystals that catch the light, and the pale glow it gives from afar
    const random = rand(173), crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.18, metalness: 0.35, emissive: 0x8c96a8, flatShading: true }), phone ? 1500 : 3200);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let placed = 0;
    for (let i = 0; i < crystals.count * 6 && placed < crystals.count; i++) {
      const [cx, cz, r] = spots[i % spots.length], a2 = random() * 6.2832, d = Math.sqrt(random()) * r;
      const x = cx + Math.cos(a2) * d, z = cz + Math.sin(a2) * d;
      if (salt(x, z) < 0.7) continue;
      const size = 0.025 + random() ** 4 * 0.17;
      q.setFromEuler(e.set(random() * 0.8 - 0.4, random() * 6, random() * 0.8 - 0.4));
      m.compose(V(x, height(x, z) + size * 0.3, z), q, V(size * 0.55, size * (0.7 + random()), size * 0.55));
      crystals.setMatrixAt(placed++, m);
    }
    crystals.count = placed;
    scene.add(crystals);
    const shine = glow(1, [[0, "rgba(225,235,255,0.55)"], [1, "rgba(225,235,255,0)"]]).material.map;
    const glows = spots.filter((c) => c[2] >= 6).map(([x, z, r]) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.42 }));
      sprite.position.set(x, height(x, z) + 1, z);
      sprite.scale.set(r * 3, r * 0.9, 1);
      scene.add(sprite);
      return sprite;
    });
    tag(scene, lang === "de" ? "Salz: eine Art Soda" : "Salt: a kind of soda", V(3.5, height(3.5, -13) + 1.9, -13), 0.8);
    const dawn = dawn_(ctx, V(12, 19, -46), 1.3, ctx.lang === "de" ? "Sonde Dawn: bei Ceres 2015 bis 2018" : "The probe Dawn: at Ceres 2015 to 2018");
    a.done();
    return {
      bloom: [0.6, 0.55, 0.78],
      update(dt, now) {
        dawn.update(dt, now);
        glows.forEach((g, i) => (g.material.opacity = 0.36 + 0.1 * Math.sin(now * 1.3 + i * 2)));
      },
    };
  },
  shots: [{ x: 1, z: -3, yaw: 0.05, pitch: -0.09 }, { x: 0, z: -2, yaw: 0.06, pitch: -0.08 }],
};

export const ahuna = {
  id: "ahuna", gravity: 0.28, speed: 2, reach: 45, pitch: 0.08, look: V(0, 16, -300),
  spots: [[0, -7, 3], [-10, -12, 4], [11, -14, 4], [8, 6, 3]],
  // each station looks at what it tells of: the mountain, the slide, the mountain again, the old domes
  tourShots: { 0: { x: 0, z: -3, yaw: 0, pitch: 0.12 }, 1: { x: -7, z: -12, yaw: 0.085, pitch: 0.1, fov: 42 }, 2: { x: 4, z: -8, yaw: 0.02, pitch: 0.12, fov: 55 }, 3: { x: -2, z: -4, yaw: 0.56, pitch: 0.05, fov: 55 } },
  height: heightOf({ seed: 181, rough: 0.4, bumps: 110, hills: 3, radius: 470000, shape: (x, z, h) => {
    const d = Math.hypot(x * 0.85, z + 340);
    const side = smooth(140 - d, 0, 105);
    const dome = (cx, cz, r, tall) => smooth(r - Math.hypot(x - cx, z - cz), 0, r * 0.8) * tall;
    return h + side * 82 * (1 + (noise(x / 26, z / 26) - 0.5) * 0.12) + side * (1 - side) * (noise(x / 3.5, z / 30) - 0.5) * 12 + (x * x + z * z) / (2 * 470000) * side + dome(-165, -250, 62, 11) + dome(185, -270, 78, 9);
  } }),
  text: {
    de: { title: "Ceres: der Eisvulkan Ahuna Mons", landing: "Landung vor dem einsamen Berg von Ceres.", note: "Der Berg ist etwa 4 km hoch und 17 km breit, hier verkleinert gezeigt.", jumped: "Etwa 16 m hoch und rund 20 Sekunden in der Luft.",
      spots: [["Ein Vulkan aus Eis", "Statt Lava quoll hier ein zäher Brei aus Salzwasser und Schlamm nach oben und erstarrte."], ["Helle Streifen", "An den steilen Hängen ist frisches, helles Material abgerutscht."], ["Jung", "Der Berg ist wohl erst einige hundert Millionen Jahre alt. Ceres war also lange aktiv."], ["Ohne Geschwister", "Ältere Eisvulkane auf Ceres sind vermutlich im Lauf der Zeit flach zerflossen. Ahuna Mons ist jung genug, um noch zu stehen."]] },
    en: { title: "Ceres: the ice volcano Ahuna Mons", landing: "Landing before the lonely mountain of Ceres.", note: "The mountain is about 4 km high and 17 km wide, shown smaller here.", jumped: "About 16 m high and some 20 seconds in the air.",
      spots: [["A volcano of ice", "Instead of lava, a thick mush of salt water and mud welled up here and froze."], ["Bright streaks", "On the steep sides, fresh bright material has slid down."], ["Young", "The mountain is probably only a few hundred million years old. So Ceres was active for long."], ["No siblings", "Older ice volcanoes on Ceres have probably slumped flat over time. Ahuna Mons is young enough to still be standing."]] },
  },
  build(ctx) {
    const a = airless(ctx, { sun: V(0.55, 0.45, -0.7), sunSize: 0.34, light: 3.6, maps: { base: [108, 104, 100], spread: 30, stones: 700, pits: 300, regolith: 700, seed: 191 }, rocks: 0x6c6864,
      tint: (x, z, y) => {
        const streak = y > 6 ? smooth(noise(x / 4, z / 60), 0.55, 0.75) : 0;
        return [1 + streak * 1.6, 1 + streak * 1.65, 1 + streak * 1.75];
      } });
    const dawn = dawn_(ctx, V(-14, 28, -62), 1.7, ctx.lang === "de" ? "Sonde Dawn: bei Ceres 2015 bis 2018" : "The probe Dawn: at Ceres 2015 to 2018");
    tag(ctx.scene, ctx.lang === "de" ? "Ahuna Mons: etwa 4 km hoch" : "Ahuna Mons: about 4 km high", V(0, 92, -340), 11);
    const shown = ahunaLive(ctx);
    a.done();
    return { update: (dt, now) => (dawn.update(dt, now), shown(now)) };
  },
};

// the mountain itself, finely built: steep flanks furrowed by gullies, a hummocked top, bright streaks, rubble round the foot
function ahunaMountain(ctx) {
  const { scene, height, phone } = ctx, na = phone ? 260 : 420, nr = phone ? 110 : 170, far = 162;
  const at = new Float32Array((na + 1) * (nr + 1) * 3), colour = new Float32Array((na + 1) * (nr + 1) * 4), index = [];
  const c = new THREE.Color();
  for (let j = 0; j <= nr; j++)
    for (let i = 0; i <= na; i++) {
      const t = i / na, a = -Math.PI / 2 + t * 6.2832, r = (j / nr) * far, k = j * (na + 1) + i;
      const x = (Math.cos(a) * r) / 0.85, z = AHUNA_Z + Math.sin(a) * r;
      const side = smooth(140 - r, 0, 105), flank = Math.min(1, side * (1 - side) * 4), edge = 1 - smooth(r, 132, far);
      const wob = noise(t * 40, r / 30) * 1.4;
      const gully = Math.abs(noise(t * 62 + wob, r / 48) - 0.5) * 2, fine = Math.abs(noise(t * 170 + wob * 3, r / 13) - 0.5) * 2;
      const stone = noise(x / 3.1, z / 3.1), grit = noise(x / 1.2, z / 1.2), top = smooth(side, 0.86, 1);
      const y = height(x, z) + edge * (1.2 + flank * (gully * 7 + fine * 2.4 - 4) + top * (noise(x / 9, z / 9) - 0.35) * 6 + (stone - 0.5) * 1.3 + (grit - 0.5) * 0.5);
      at.set([x, y, z], k * 3);
      const streak = smooth(noise(t * 75 + wob, r / 110) * 0.75 + noise(t * 230, r / 40) * 0.25 + Math.max(0, -Math.cos(a - 0.9)) * 0.07, 0.49, 0.63) * smooth(side, 0.05, 0.35) * (1 - smooth(side, 0.9, 1));
      const tone = 0.34 + gully * 0.1 * flank + (stone - 0.5) * 0.14 + (grit - 0.5) * 0.1 + (1 - flank) * 0.04;
      c.setRGB(tone * 1.04, tone, tone * 0.95, THREE.SRGBColorSpace).lerp(new THREE.Color().setRGB(0.86, 0.89, 0.93, THREE.SRGBColorSpace), Math.min(1, streak * (0.8 + stone * 0.4)));
      colour.set([c.r, c.g, c.b, 1 - smooth(r + (noise(x / 7, z / 7) - 0.5) * 24, 128, far - 6)], k * 4);
      if (i < na && j < nr) index.push(k, k + 1, k + na + 1, k + 1, k + na + 2, k + na + 1);
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3));
  shape.setAttribute("color", new THREE.BufferAttribute(colour, 4));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const mountain = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.82, emissive: 0x0c0d10, side: THREE.DoubleSide }));
  mountain.renderOrder = -1;
  scene.add(mountain);
}

// the stations show the real mountain: rock sliding down its flank, its older flattened sisters far off
const AHUNA_Z = -340;
function ahunaLive(ctx) {
  const { scene, height, lang, phone } = ctx, de = lang === "de", random = rand(197);
  ahunaMountain(ctx);
  // 2: fresh bright blocks tumbling down the steep front, over and over, with dust where they land
  const lump = new THREE.IcosahedronGeometry(1, 1), p = lump.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.6 + noise(v.x * 2.4, v.y * 2.4 + v.z * 1.3) * 0.75);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const fresh = new THREE.MeshStandardMaterial({ color: 0xd4dbe6, roughness: 0.75, emissive: 0x202226, flatShading: true });
  const slide = new THREE.InstancedMesh(lump, fresh, phone ? 110 : 210), o = new THREE.Object3D();
  const way = Array.from({ length: slide.count }, () => ({ x: -34 + random() * 17, lag: random(), size: 0.3 + random() ** 3 * 1.7, turn: random() * 6 }));
  slide.frustumCulled = false;
  scene.add(slide);
  const puff = glow(1, [[0, "rgba(225,225,230,0.5)"], [1, "rgba(225,225,230,0)"]]).material.map;
  const dust = Array.from({ length: 9 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false }));
    scene.add(s);
    return s;
  });
  tag(scene, de ? "Frischer Rutsch: helles Material" : "Fresh slide: bright material", V(-27, height(-27, AHUNA_Z + 90) + 16, AHUNA_Z + 90), 6);
  // 4: older ice volcanoes that have sagged flat
  for (const [x, z] of [[-165, -250], [185, -270]]) tag(scene, de ? "Ältere Kuppe: fast zerflossen" : "Older dome: almost sunk flat", V(x, height(x, z) + 14, z), 8);
  return (now) => {
    way.forEach((w, i) => {
      // faster and faster from near the summit to the foot
      const k = (now * 0.075 + w.lag) % 1, d = 42 + k * k * 98, x = w.x * (0.5 + k * 0.6) , z = AHUNA_Z + d;
      o.position.set(x, height(x, z) + 1.6 + w.size * 0.45 + Math.abs(Math.sin(k * 40 + w.turn)) * 1.6 * k, z);
      o.scale.set(w.size, w.size * 0.7, w.size * 0.85);
      o.rotation.set(k * 18 + w.turn, w.turn, k * 11);
      o.updateMatrix();
      slide.setMatrixAt(i, o.matrix);
    });
    slide.instanceMatrix.needsUpdate = true;
    dust.forEach((s, i) => {
      const k = (now * 0.2 + i / dust.length) % 1, x = -30 + (i % 5) * 5, z = AHUNA_Z + 105 + (i % 3) * 12;
      s.position.set(x, height(x, z) + 2 + k * 7, z);
      s.scale.setScalar(6 + k * 18);
      s.material.opacity = 0.55 * (1 - k);
    });
  };
}

// Dawn, the probe that came to Vesta and then to Ceres, drifting overhead on its ion drive
function dawn_(ctx, at, size, label, sway = 14) {
  const probe = dawnProbe();
  probe.scale.setScalar(size);
  probe.position.copy(at);
  probe.traverse((o) => {
    o.castShadow = false;
    // lit a little of its own, so that body and wings stand out against the black
    if (o.isMesh && o.material.isMeshStandardMaterial) (o.material = o.material.clone()), o.material.emissive.set(0x3a3f4a), (o.material.emissiveMap = o.material.map);
  });
  const fill = new THREE.PointLight(0xdfe8ff, 2.2, 24, 0.6);
  probe.add(fill);
  fill.position.set(0, 2, 5);
  ctx.scene.add(probe);
  const name = tag(ctx.scene, label, at.clone().add(V(0, size * 2.4, 0)), size * 1.3);
  return {
    update(dt, now) {
      probe.position.set(at.x + Math.sin(now * 0.06) * sway, at.y + Math.sin(now * 0.21) * 0.8, at.z);
      probe.rotation.set(0.45, Math.sin(now * 0.1) * 0.4, 0.14);
      name.position.set(probe.position.x, probe.position.y + size * 2.4, at.z);
    },
  };
}
