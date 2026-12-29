// Near home, in space and time: a cave under the Moon, the dust fountains of the Martian spring, the northern lights, the birth of the Moon,
// the day of the great asteroid and the morning of Chelyabinsk.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, airSky, mirror, materials, parts, untile, crease } from "./kit.js";
import { tag, livingEarth } from "./extras.js";
import { blocks, broken, cars, birches, heaps, people, skyline } from "./city.js";
import { sauropod, fernGeometry, conifers, flora } from "./saurian.js";
import { swarm, light, lump } from "./space.js";
import { billows, ease } from "./film.js";
import { openRoof } from "./cavehole.js";
import { rockDetail } from "./detail.js";
import { climber, boom } from "./climber.js";
import { smokeTrail } from "./trail.js";
import { rimLoop, rimColumns, shaftRock, groundAbove } from "./moonpit.js";

// ---- the cave under the Moon
// how far the wall of the cave stands out or in: rough rock, benches left by the lava as it sank, and ribs where the roof arches
const caveWall = (a, z) => {
  const bench = smooth(Math.sin(Math.sin(a) * 17 + noise(z / 22, a) * 3), 0.72, 1) * (1 - smooth(Math.sin(a), 0.35, 0.7));
  const rib = Math.max(0, Math.sin(z / 5.5 + noise(a * 2, z / 14) * 4)) ** 5;
  return 1 + (noise(a * 6, z / 9) - 0.5) * 0.3 + (noise(a * 19, z / 3) - 0.5) * 0.1 + (noise(a * 47, z / 1.3) - 0.5) * 0.04 - bench * 0.085 - rib * 0.06;
};

// one of the crew comes down through the hole on a rope: the lamp of the helmet wanders over the rock
function descent(scene, height, hole, phone) {
  const x = hole.x + 1.6, z = hole.z + 2.2, foot = height(x, z), top = 33;
  const man = climber(phone);
  const lamp = new THREE.SpotLight(0xdfe9ff, 240, 60, 0.5, 0.6, 1.5), lit = light(0.3, "rgba(255,255,255,1)", "rgba(150,190,255,0)", "rgba(210,225,255,0.3)");
  man.group.position.set(x, foot, z);
  // the rope is fastened to an arm that reaches from the edge of the pit out over the drop
  const out = V(x - hole.x, 0, z - hole.z).normalize();
  scene.add(man.group, lamp, lamp.target, lit, boom([hole.x + out.x * 24, 33.2, hole.z + out.z * 24], [x, top, z]));
  return (now) => {
    // down in slow stretches, a rest on each; at the bottom he stands and looks round
    const u = Math.min(1, ((now + 4) % 90) / 46), step = Math.min(1, u * 1.02), y = foot - 0.1 + (1 - (step - Math.sin(step * 37.7) / 37.7)) * 17.5;
    const turn = 0.4 + Math.sin(now * 0.23) * 0.7;
    man.group.rotation.set(0, turn, 0);
    man.hang(y, top, foot);
    const dx = Math.sin(turn), dz = Math.cos(turn);
    // (the body hangs behind the rope: the lamp sits on the helmet)
    lamp.position.set(x - dx * 0.16, y + 1.86, z - dz * 0.16);
    lit.position.set(lamp.position.x + dz * 0.19, lamp.position.y, lamp.position.z - dx * 0.19);
    lamp.target.position.set(lamp.position.x + dx * 10, y + 2 + Math.sin(now * 0.31) * 3.4, lamp.position.z + dz * 10);
  };
}

// the way down into the cave: over the ground of the Moon to the hole, down the shaft, out to where one stands
const curve = (points) => new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal");
const caveWay = curve([[14, 92, 52], [1, 60, 4], [-3, 43, -17], [-3.5, 29, -22], [-3, 17, -20], [-1, 9, -9], [0, 0, 4]]);
const caveLook = curve([[0, 32, -22], [-1, 26, -22], [-1, 12, -23], [0, 4, -24], [0, 4, -27], [0, 9, -30]]);

// up the rope to the edge of the pit: the eye is pulled up through the middle of the shaft and set down on the rim,
// with the sky, the Earth and the hole below to look into
function ascent(stand, word) {
  let way = null, t = 0, seen = -9, clock = 0;
  const from = new THREE.Vector3();
  const ride = {
    name: word ? "Hinauf zum Rand" : "Up to the rim",
    hint: word ? "Zieh am Bild, um dich umzusehen. Zurück: noch einmal tippen. Im echten Sonnenlicht sähe man nur wenige Sterne." : "Drag to look round. Back down: tap again. In real sunlight one would see only a few stars.",
    drive() {},
    eye(rig, cam, yaw, pitch, dt) {
      if (clock - seen > 0.5) {
        cam.getWorldPosition(from);
        way = curve([from.toArray(), [-1, 12, -19], [-2.6, 27, -22], [-2.4, 38.5, -19], stand]);
        t = 0;
      }
      seen = clock;
      t = Math.min(1, t + dt / 12);
      const u = t * t * (3 - 2 * t);
      rig.position.copy(way.getPoint(u));
      cam.position.set(0, 0, 0);
      // looking up the shaft on the way, out to the sky once at the top
      const up = 0.1 + 1.05 * smooth(u, 0, 0.25) * (1 - smooth(u, 0.72, 1)) + 0.43 * smooth(u, 0.72, 1);
      cam.rotation.set(THREE.MathUtils.clamp(up + pitch + 0.12, -1.45, 1.45), yaw, 0);
    },
  };
  return { ride, tick: (now) => (clock = now) };
}

// a block broken out of the roof: flat faces that meet in sharp edges
function shard(seed) {
  const pick = rand(seed), g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 11 }, () => [new THREE.Vector3(pick() * 2 - 1, pick() * 2 - 1, pick() * 2 - 1).normalize(), 0.46 + pick() * 0.34]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const [n, d] of cuts) {
      const over = v.dot(n) - d;
      if (over > 0) v.addScaledVector(n, -over);
    }
    v.multiplyScalar(0.9 + noise(v.x * 6 + v.z * 3, v.y * 6 + seed) * 0.2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return crease(g, 0.9);
}

export const lavatube = {
  arrive: { path: (u) => caveWay.getPoint(u), aim: (u) => caveLook.getPoint(u), seconds: 11 },
  place: { de: "Meer der Ruhe", en: "Sea of Tranquillity" },
  id: "lavatube", gravity: 1.62, speed: 2.4, reach: 22, pitch: 0.16, look: V(0, 9, -30),
  spots: [[0, -6, 3], [-8, -16, 3.5], [8, -20, 4]],
  // where the tour stops: always beside the boards, and the straight ways between lead round them
  tourShots: [{ x: 0, z: 0, yaw: 0, pitch: 0.62 }, { x: -5, z: -10, yaw: 0.22, pitch: 0.08 }, { x: 4.5, z: -13, yaw: -0.3, pitch: 0.12 }],
  exposure: 1.1,
  // old ropy lava on the floor, and under the hole the cone of what fell from the roof
  height: heightOf({ seed: 271, rough: 1, bumps: 260, radius: 1737400, shape: (x, z, h) => {
    const ropes = Math.sin(z * 4.2 + Math.abs(x) * 0.7 + noise(x / 2.5, z / 2.5) * 5) * 0.06 * smooth(noise(x / 8, z / 8), 0.45, 0.65);
    const cone = smooth(8.5 - Math.hypot(x + 1, z + 24), 0, 8);
    return h + ropes + cone * (3.2 + (noise(x / 1.6, z / 1.6) - 0.5) * 1.1);
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.16 }, { x: 0, z: 0, yaw: 0, pitch: 0.62 }, { x: 0, z: -6, yaw: 0, pitch: 0.06 }, { x: -6, z: 4, yaw: -0.5, pitch: 0.14 }],
  text: {
    de: { title: "Mond: die Höhle unter dem Loch", landing: "Abstieg durch ein Loch im Mondboden in eine alte Lavaröhre.", note: "Der Gang ist hier frei nachgebaut.", jumped: "Etwa 3 m hoch.",
      spots: [["Das Loch oben", "Ein eingestürztes Stück Decke. Im Meer der Ruhe ist so ein Schacht rund 100 m tief."], ["Ein Gang aus Lava", "Vor Milliarden Jahren floss hier Gestein wie ein Fluss. Außen wurde es fest, innen lief es aus."], ["Ein Haus für Menschen", "Hier schützt der Fels vor Strahlung, Meteoriten und den großen Temperatursprüngen."]] },
    en: { title: "Moon: the cave under the hole", landing: "Down through a hole in the lunar ground into an old lava tube.", note: "The passage is freely reconstructed here.", jumped: "About 3 m high.",
      spots: [["The hole above", "A collapsed piece of the roof. In the Sea of Tranquillity such a shaft is about 100 m deep."], ["A passage of lava", "Billions of years ago rock flowed here like a river. The outside set hard, the inside drained away."], ["A home for people", "Here the rock shields from radiation, meteorites and the great swings of temperature."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, height, lang } = ctx;
    const word = lang === "de";
    scene.fog = new THREE.FogExp2(0x07060a, 0.006);
    scene.add(new THREE.HemisphereLight(0x868a94, 0x4a443c, 0.55));
    const maps = surfaceMaps({ base: [92, 84, 80], spread: 34, stones: 1500, pits: 200, regolith: 800, seed: 273 }, 130, phone ? 512 : 1024);
    const grain = rockDetail(phone);
    const floor = ground(height, maps, null, phone, 200);
    grain(floor.material, "floor", { size: 1.9, bump: 0.018, tone: 0.45 });
    scene.add(floor);
    const rock = surfaceMaps({ base: [92, 84, 80], spread: 34, stones: 250, pits: 40, seed: 274 }, 1, 512);
    const grit = stones(height, { count: phone ? 700 : 1500, near: 1.3, far: 24, small: 0.03, big: 0.22, color: 0x6c625c, sharp: true, maps: rock, seed: 4 });
    grain(grit.children[0].material, "grit", { size: 0.7, bump: 0.02, tone: 0.55 }); // (the three shapes share one material)
    scene.add(grit);
    const boulders = stones(height, { count: phone ? 100 : 220, near: 7, far: 28, small: 0.2, big: 1.5, color: 0x6c625c, sharp: true, jagged: true, maps: rock, seed: 9 });
    grain(boulders.children[0].material, "boulders", { size: 0.7, bump: 0.02, tone: 0.55 }); // (the three shapes share one material)
    scene.add(boulders);
    // the vault: a long rough tube with a round hole broken through its roof
    const R = 28, hole = V(0, 0, -22);
    const shape = new THREE.CylinderGeometry(R, R, 240, phone ? 120 : 200, phone ? 120 : 200, true).rotateX(Math.PI / 2);
    const at = shape.attributes.position, colours = new Float32Array(at.count * 3);
    // how far the rock stands from the middle of the tube: where a flow stood for a while it left a bench along the wall
    const reachOf = (a, z) => {
      const h = R * Math.sin(a) * 0.8 - 3, f = h * 0.36 + noise(a * 2, z / 16) * 0.9, step = f - Math.floor(f);
      return caveWall(a, z) * (1 - 0.055 * smooth(step, 0.05, 0.2) * (1 - smooth(step, 0.42, 0.75)) * (1 - smooth(h, 9, 15)));
    };
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(y, x);
      const k = reachOf(a, z);
      at.setXYZ(i, x * k, y * k * 0.8 - 3, z);
      // grey basalt with a brown glaze in patches, and fine flow lines left by the sinking lava
      const line = smooth(Math.sin(y * 2.1 + noise(a * 3, z / 7) * 5), 0.55, 0.95), glaze = smooth(noise(a * 4, z / 11), 0.5, 0.72);
      const tone = 0.48 + noise(a * 9, z / 5) * 0.55 + noise(a * 31, z / 1.8) * 0.2 + line * 0.2;
      colours.set([tone * (1 + glaze * 0.16), tone * (0.9 - glaze * 0.04), tone * (0.82 - glaze * 0.14)], i * 3);
    }
    shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    // the hole broken through the roof, and the shaft from its rim up to the surface: one piece with the vault
    const rim = (a) => 9 + (noise(Math.cos(a) * 2.6 + 4, Math.sin(a) * 2.6 + 4) - 0.5) * 4.2 + (noise(Math.cos(a) * 9, Math.sin(a) * 9) - 0.5) * 1.6;
    const top = 32, depth = 4.6, wide = 10.5; // the ground up there, and how deep and wide the funnel at the mouth is
    const cut = openRoof(at.array, [...shape.index.array], { cx: hole.x, cz: hole.z, rim, minY: 6 });
    shape.setIndex(cut.index);
    shape.computeVertexNormals();
    shape.setAttribute("aSun", new THREE.BufferAttribute(new Float32Array(at.count), 1));
    const columns = rimColumns(at.array, rimLoop(cut.edges), phone ? 4 : 6);
    const fine = shaftRock(columns, { cx: hole.x, cz: hole.z, top: top - depth, rows: phone ? 46 : 80, noise });
    const shaftUv = new Float32Array((fine.positions.length / 3) * 2);
    for (let n = 0; n < shaftUv.length / 2; n += 3) {
      // the picture runs round the shaft; a corner on the seam of the angle is brought to the side of the first one
      let first = 0;
      for (let k = 0; k < 3; k++) {
        const i = (n + k) * 3;
        let a = Math.atan2(fine.positions[i + 2] - hole.z, fine.positions[i] - hole.x);
        if (k === 0) first = a;
        else if (Math.abs(a - first) > Math.PI) a += a < first ? Math.PI * 2 : -Math.PI * 2;
        shaftUv.set([(a * 11) / 13, fine.positions[i + 1] / 13], (n + k) * 2);
      }
    }
    for (let i = 0; i < shaftUv.length; i += 2) (shaftUv[i] /= 14), (shaftUv[i + 1] /= 18); // (the wall's picture is repeated 14 by 18)
    const shaft = new THREE.BufferGeometry();
    for (const [name, data, size] of [["position", fine.positions, 3], ["uv", shaftUv, 2], ["color", fine.colours, 3], ["aSun", fine.sun, 1], ["normal", fine.normals, 3]]) shaft.setAttribute(name, new THREE.BufferAttribute(data, size));
    // the ground of the Moon up there, the stars over it, and the spot on the rim where one stands
    scene.add(stars(phone ? 2500 : 4500));
    const stand = [hole.x, top + 1.7, hole.z + 19];
    {
      const pick = rand(291), towards = V(-0.75, 0.42, 0.35).normalize();
      const craters = Array.from({ length: 140 }, () => {
        const a = pick() * 6.2832, r = 2.4 + pick() ** 3.5 * 24, d = 24 + r + pick() ** 1.7 * 240;
        return { x: hole.x + Math.cos(a) * d, z: hole.z + Math.sin(a) * d, r };
      });
      const ground_ = groundAbove(fine.mouth, { cx: hole.x, cz: hole.z, top, depth, wide, reach: 500, rows: phone ? 90 : 130, noise, craters });
      const land = new THREE.BufferGeometry();
      land.setAttribute("position", new THREE.BufferAttribute(ground_.positions, 3));
      land.setAttribute("normal", new THREE.BufferAttribute(ground_.normals, 3));
      let nearest = Infinity;
      for (let i = 0; i < ground_.positions.length; i += 3) {
        const d = Math.hypot(ground_.positions[i] - stand[0], ground_.positions[i + 2] - stand[2]);
        if (d < nearest) (nearest = d), (stand[1] = ground_.positions[i + 1] + 1.7);
      }
      // the blocks thrown about, on the slope of the funnel and round it: where each lies and how big
      const pos = ground_.positions, spot = new Map();
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], z = pos[i + 2];
        if (Math.hypot(x - hole.x, z - hole.z) < 75) spot.set(`${Math.round(x)},${Math.round(z)}`, pos[i + 1]);
      }
      const lie = [];
      while (lie.length < (phone ? 300 : 700)) {
        const a = pick() * 6.2832, d = 12.5 + pick() ** 2.2 * 55, x = hole.x + Math.cos(a) * d, z = hole.z + Math.sin(a) * d, y = spot.get(`${Math.round(x)},${Math.round(z)}`);
        if (y !== undefined) lie.push({ x, y, z, size: 0.12 + pick() ** 5 * 2, turn: pick() });
      }
      // lit by a low Sun, reckoned once into the colours: ground, shade of the slopes and the shadow each block throws
      const nrm = land.attributes.normal, lit = new Float32Array(pos.length), uv = new Float32Array((pos.length / 3) * 2);
      const big = lie.filter((b) => b.size > 0.45), shadowAt = new Map(), away = V(-towards.x, 0, -towards.z).normalize();
      for (let i = 0; i < pos.length / 3; i++) {
        const x = pos[i * 3], z = pos[i * 3 + 2], up = -1; // (the faces of the pit look into the rock)
        let v = (0.09 + Math.max(0, up * (nrm.getX(i) * towards.x + nrm.getY(i) * towards.y + nrm.getZ(i) * towards.z)) * 1.6) * (0.82 + noise(x / 31, z / 31) * 0.36);
        const key = `${x.toFixed(2)},${z.toFixed(2)}`;
        let shade = shadowAt.get(key);
        if (shade === undefined) {
          shade = 1;
          if (Math.hypot(x - hole.x, z - hole.z) < 75) {
            for (const b of big) {
              // the shadow lies on the far side from the Sun, longer than the block
              const dx = x - b.x, dz = z - b.z;
              if (Math.abs(dx) > b.size * 3.4 || Math.abs(dz) > b.size * 3.4) continue;
              const along = dx * away.x + dz * away.z, across = Math.abs(dx * away.z - dz * away.x);
              shade = Math.min(shade, 1 - 0.75 * (1 - smooth(across, b.size * 0.45, b.size)) * smooth(along, -b.size * 0.9, 0) * (1 - smooth(along, b.size * 1.2, b.size * 2.6)));
            }
          }
          shadowAt.set(key, shade);
        }
        v *= shade * ground_.colours[i * 3];
        lit.set([v, v * 0.97, v * 0.93], i * 3);
        uv.set([x / 9, z / 9], i * 2);
      }
      land.setAttribute("color", new THREE.BufferAttribute(lit, 3));
      land.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const dust = surfaceMaps({ base: [128, 122, 116], spread: 30, stones: 900, pits: 420, regolith: 900, seed: 293 }, 1, phone ? 512 : 1024);
      const above = new THREE.MeshBasicMaterial({ map: dust.map, vertexColors: true, side: THREE.DoubleSide, fog: false });
      above.onBeforeCompile = (shader) => (shader.fragmentShader = untile(shader.fragmentShader).replace("#include <map_fragment>", "diffuseColor *= untiled(map, vMapUv);"));
      const moon = new THREE.Mesh(land, above);
      moon.frustumCulled = false;
      scene.add(moon);
      const seat = new THREE.Object3D(), tint = new THREE.Color(), rockMat = new THREE.MeshBasicMaterial({ map: dust.map, vertexColors: true, fog: false });
      [17, 53, 89].forEach((seed, kind) => {
        const block = shard(seed), bn = block.attributes.normal, shadeOf = new Float32Array(bn.count * 3);
        for (let i = 0; i < bn.count; i++) {
          const v = 0.1 + Math.max(0, bn.getX(i) * towards.x + bn.getY(i) * towards.y + bn.getZ(i) * towards.z) * 1.6;
          shadeOf.set([v, v * 0.97, v * 0.93], i * 3);
        }
        block.setAttribute("color", new THREE.BufferAttribute(shadeOf, 3));
        const mine = lie.filter((_, i) => i % 3 === kind), stone = new THREE.InstancedMesh(block, rockMat, mine.length);
        mine.forEach((b, i) => {
          seat.position.set(b.x, b.y + b.size * 0.08, b.z); // (sunk into the dust)
          seat.scale.set(b.size, b.size * (0.45 + b.turn * 0.3), b.size * 0.8);
          seat.rotation.set((b.turn - 0.5) * 0.4, (b.turn - 0.5) * 0.9, (0.5 - b.turn) * 0.3); // (turned only a little: the shade stays on the far side)
          seat.updateMatrix();
          stone.setMatrixAt(i, seat.matrix);
          stone.setColorAt(i, tint.setScalar(0.75 + b.turn * 0.45));
        });
        stone.frustumCulled = false;
        scene.add(stone);
      });
    }
    const skin = surfaceMaps({ base: [96, 90, 86], spread: 36, stones: 900, pits: 260, seed: 275 }, 1, 1024);
    skin.map.repeat.set(14, 18), skin.normalMap.repeat.set(14, 18);
    const wall = new THREE.MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, normalScale: new THREE.Vector2(2, 2), vertexColors: true, roughness: 0.96, side: THREE.BackSide });
    wall.onBeforeCompile = (shader) => {
      shader.vertexShader = "attribute float aSun; varying float vSun; varying vec3 vRoof;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRoof = position; vSun = aSun;");
      shader.fragmentShader = "varying float vSun; varying vec3 vRoof; float lavaH;\n" + shader.fragmentShader;
      // laid so that no tile is seen to come round again
      shader.fragmentShader = untile(shader.fragmentShader).replace("#include <map_fragment>", "diffuseColor *= untiled(map, vMapUv);")
        .replace("#include <normal_fragment_maps>", "vec3 mapN = untiled(normalMap, vNormalMapUv).xyz * 2.0 - 1.0; mapN.xy *= normalScale; normal = normalize(tbn * mapN);");
      // the layers of the flows, one upon the other: dark, rusty and grey beds, each with a lip that catches the low light
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>
          {
            float wave = uNoise(vRoof.zy * vec2(0.09, 0.25)) * 1.7 + uNoise(vec2(vRoof.z, vRoof.x) * 0.4) * 0.5;
            float f = vRoof.y * 0.52 + wave * 1.4, bed = floor(f), in_ = fract(f);
            float tone = uHash(vec2(bed, 3.7)), thin = uNoise(vec2(vRoof.y * 7.0 + wave * 3.0, vRoof.z * 0.15));
            vec3 col = mix(vec3(0.66, 0.68, 0.72), vec3(1.12, 1.04, 0.96), smoothstep(0.35, 0.8, tone));
            // (grey basalt: the brown glaze of the picture below is taken back)
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.6);
            col *= 0.82 + tone * 0.24 + thin * 0.22;
            col *= 1.0 - (1.0 - smoothstep(0.0, 0.12, in_)) * 0.3 * smoothstep(0.3, 0.7, uNoise(vRoof.zx * 0.23));
            diffuseColor.rgb *= col;
            float px = length(fwidth(vRoof));
            lavaH = (smoothstep(0.0, 0.3, in_) * 0.55 - smoothstep(0.75, 1.0, in_) * 0.25 + thin * 0.08 * (1.0 - smoothstep(0.05, 0.2, px))) * (1.0 - smoothstep(10.0, 16.0, vRoof.y));
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx);
            float det = dot(dx, r1);
            vec3 slope = sign(det) * (dFdx(lavaH) * r1 + dFdy(lavaH) * r2);
            normal = normalize(abs(det) * normal - slope * 0.9);
          }
          totalEmissiveRadiance += diffuseColor.rgb * vSun;`);
    };
    grain(wall, "wall", { size: 2.4, bump: 0.05, tone: 0.55 });
    scene.add(new THREE.Mesh(shape, wall), new THREE.Mesh(shaft, wall));
    for (const end of [-119, 119]) {
      const dark = new THREE.Mesh(new THREE.CircleGeometry(R * 1.1, 48), new THREE.MeshBasicMaterial({ color: 0x040305, side: THREE.DoubleSide, fog: false }));
      dark.position.set(0, -3, end);
      scene.add(dark);
    }
    // broken rock under the hole: slabs of the roof, the blocks they broke into and the grit between them
    {
      const basalt = new THREE.MeshStandardMaterial({ color: 0x8a7a6e, map: rock.map, normalMap: rock.normalMap, roughness: 0.95 });
      grain(basalt, "heap", { size: 1.1, bump: 0.035, tone: 0.65 });
      const scatter = rand(279), seat = new THREE.Object3D();
      const strew = (count, material, shapeOf, place) => {
        const mesh = new THREE.InstancedMesh(shapeOf, material, count);
        for (let i = 0; i < count; i++) {
          place(i);
          seat.updateMatrix();
          mesh.setMatrixAt(i, seat.matrix);
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        scene.add(mesh);
      };
      const tint = new THREE.Color();
      // [how many, smallest, how much bigger, how far out, how flat]
      for (const [count, small, more, far, flat, seed] of [[9, 1.5, 1.1, 4.5, 0.42, 31], [46, 0.5, 0.9, 6.5, 0.62, 47], [phone ? 90 : 170, 0.22, 0.4, 8.5, 0.7, 63], [phone ? 420 : 900, 0.06, 0.16, 10.5, 0.7, 79]]) {
        const mesh = new THREE.InstancedMesh(shard(seed), basalt, count);
        for (let i = 0; i < count; i++) {
          const a = scatter() * 6.2832, d = scatter() ** 0.65 * far, x = -1 + Math.cos(a) * d, z = -24 + Math.sin(a) * d, size = small + scatter() ** 2 * more;
          // (sunk a little into the heap, leaning as they fell)
          seat.position.set(x, height(x, z) + size * flat * 0.2, z);
          seat.scale.set(size, size * flat * (0.8 + scatter() * 0.4), size * (0.6 + scatter() * 0.4));
          seat.rotation.set((scatter() - 0.5) * 0.9, scatter() * 6.28, (scatter() - 0.5) * 0.9);
          seat.updateMatrix();
          mesh.setMatrixAt(i, seat.matrix);
          mesh.setColorAt(i, tint.setScalar(0.62 + scatter() * 0.55));
        }
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        scene.add(mesh);
      }
    }
    // high in the sky of the Sea of Tranquillity stands the Earth: here it shines straight down the shaft
    const down = V(0, 0.8, -0.6).normalize(), sky = livingEarth(9, V(-0.6, -0.3, 0.5).normalize(), phone);
    sky.position.copy(down).multiplyScalar(420);
    scene.add(sky);
    const overhead = tag(scene, word ? "Durch das Loch: die Erde" : "Through the hole: the Earth", down.clone().multiplyScalar(36).add(V(0, 3.4, 0)), 2.6); overhead.material.depthTest = false;
    // the Sun through the hole: a hard, bright patch in the shape of the opening on the heap below. Without air no beam shows.
    const shape_ = document.createElement("canvas");
    shape_.width = shape_.height = 256;
    const g = shape_.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#fff";
    g.filter = "blur(17px)"; // (the walls of the shaft stand far up: the edge of their shadow is soft)
    g.beginPath();
    for (let k = 0; k < 90; k++) {
      const a = (k / 90) * 6.2832, r = 96 + (noise(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5) - 0.5) * 70 + (noise(Math.cos(a) * 11, Math.sin(a) * 11) - 0.5) * 22;
      g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    g.fill();
    const sun = new THREE.SpotLight(0xffe9cf, 2.3, 0, 0.36, 0.75, 0);
    sun.map = new THREE.CanvasTexture(shape_);
    sun.position.set(hole.x + 5, 34, hole.z + 3);
    sun.target.position.set(hole.x - 1, 0, hole.z - 2);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    sun.shadow.bias = -0.0005;
    scene.add(sun, sun.target);
    // the light that the sunlit floor throws back up the walls, warm and from below, and a faint trace of it far down the passage
    for (const [x, y, z, colour, power] of [[-1, 10.5, -24, 0xecdcc8, 380], [-10, 7, -58, 0xd8ccc0, 110], [7, 6, -95, 0xd0c4b8, 90]]) {
      const bounce = new THREE.PointLight(colour, power, 0, 1.7);
      bounce.position.set(x, y, z);
      scene.add(bounce);
    }
    const lamp = new THREE.PointLight(0xe8ecf8, 16, 30, 1.6);
    lamp.position.set(0, 3.2, 2);
    scene.add(lamp);
    const roofBoard = tag(scene, word ? "Decke: etwa 100 m Fels und Schacht" : "Above: about 100 m of rock and shaft", V(-4.5, 13.5, -31), 2.2);
    const roped = descent(scene, height, hole, phone);
    const climb = ascent(stand, word);
    mirror(renderer, scene, 0x15121a, 0x201810, V(0, 1, 0));
    return {
      bloom: [0.7, 0.6, 0.7],
      vehicles: [climb.ride],
      update: (dt, now, rig) => {
        climb.tick(now);
        roped(now);
        overhead.visible = roofBoard.visible = !rig || rig.position.y < 0.05;
      },
    };
  },
};

// ---- the spring of the Martian south: dust fountains through the ice
const vents = [[-9, -24, 17], [13, -38, 24], [-30, -70, 30], [34, -90, 34], [-24, -40, 14], [24, -60, 22], [-52, -100, 32], [8, -124, 40], [62, -132, 34], [-16, 30, 20], [20, 46, 28], [-42, 62, 34], [10, 88, 30], [48, 18, 22], [-52, 8, 24]];
// the throat of a fountain of gas and sand: a narrow jet that fans out towards its top and leans with the wind, streaked by the rising sand
function spout(scene, tall, k, phone) {
  const uniforms = { uTime: { value: k * 5 }, uTall: { value: tall } };
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, phone ? 24 : 40, 48, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uTall; varying vec3 vRound, vNormalW, vEye; varying float vUp;
      void main() {
        float up = position.y, r = 0.16 + uTall * (0.018 * up + 0.13 * up * up * up);
        vec4 world = modelMatrix * vec4(position.x * r + 0.93 * up * up * uTall * 0.12, up * uTall * 0.96, position.z * r + 0.36 * up * up * uTall * 0.12, 1.0);
        vUp = up; vRound = vec3(position.x, up, position.z);
        vNormalW = normalize(vec3(position.x, 0.0, position.z)); vEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform float uTime, uTall; varying vec3 vRound, vNormalW, vEye; varying float vUp;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        vec2 round_ = normalize(vRound.xz);
        float streak = noise(vec3(round_ * 3.5, vUp * uTall * 0.45 - uTime * 3.2)) * 0.62 + noise(vec3(round_ * 9.0, vUp * uTall * 1.5 - uTime * 7.0)) * 0.38;
        float thick = pow(clamp(abs(dot(normalize(vEye * vec3(1.0, 0.0, 1.0)), vNormalW)), 0.0001, 1.0), 1.8);
        float left = clamp(1.0 - vUp, 0.0001, 1.0);
        float alpha = thick * smoothstep(0.22, 0.75, streak + 0.25 * left) * smoothstep(0.0, 0.01, vUp) * smoothstep(0.0, 0.45, left) * 0.92;
        gl_FragColor = vec4(mix(vec3(0.045, 0.028, 0.025), vec3(0.42, 0.33, 0.31), streak * streak), alpha);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, move: (now) => (uniforms.uTime.value = now + k * 5) };
}

export const co2jets = {
  id: "co2jets", gravity: 3.72, speed: 2.6, reach: 44, pitch: 0.08, look: V(0, 8, -40),
  spots: [[0, -7, 3], [-7, -18, 4], [11, -15, 4]],
  height: heightOf({ seed: 281, rough: 0.35, bumps: 70, hills: 7, radius: 3389500 }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.08 }, { x: 0, z: 0, yaw: 0.25, pitch: 0.18 }, { x: -2, z: -8, yaw: 0.2, pitch: -0.2 }, { x: -12, z: -16.5, yaw: -0.36, pitch: -0.24 }],
  text: {
    de: { title: "Mars: Frühling am Südpol", landing: "Landung auf dem Eis aus gefrorenem Kohlendioxid, wenn die Sonne zurückkommt.", note: "Dass hier Gas ausbricht, ist gut belegt. Die Fontäne selbst hat noch niemand gesehen.", jumped: "Etwa 1,2 m hoch.",
      spots: [["Fontänen", "Die Sonne scheint durch das klare Eis. Darunter wird es zu Gas, der Druck steigt, bis es aufbricht."], ["Dunkle Fächer", "Der mitgerissene Sand fällt herab und malt dunkle Fahnen aufs Eis. Die sieht man aus der Umlaufbahn."], ["Die „Spinnen“", "Das Gas fräst verzweigte Rinnen in den Boden. Von oben sehen sie aus wie Spinnen."]] },
    en: { title: "Mars: spring at the south pole", landing: "Landing on the ice of frozen carbon dioxide as the Sun returns.", note: "That gas breaks out here is well supported. No one has yet seen a fountain itself.", jumped: "About 1.2 m high.",
      spots: [["Fountains", "The Sun shines through the clear ice. Below it turns to gas, pressure builds until it bursts."], ["Dark fans", "The dragged sand falls and paints dark flags on the ice. They are seen from orbit."], ["The “spiders”", "The gas carves branching gullies into the ground. From above they look like spiders."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, height, lang } = ctx;
    const sun = V(-0.72, 0.2, -0.66).normalize();
    scene.add(airSky({ low: 0xd8b8a8, mid: 0x9a7880, top: 0x2c2438, halo: 0xbcd4ff, sun, tight: 16, disc: 0.0032 }));
    scene.fog = new THREE.FogExp2(0xc4a8a0, 0.0038);
    scene.add(new THREE.HemisphereLight(0xc8c0d8, 0x605048, 0.9));
    sunLight(scene, sun, 0xffe8d8, 2.6, phone);
    // ice with the dark fans lying downwind of the vents, and the spiders
    const tint = (x, z) => {
      let dark = 0;
      for (const [vx, vz] of vents) {
        const along = (x - vx) * 0.93 + (z - vz) * 0.36, across = -(x - vx) * 0.36 + (z - vz) * 0.93;
        if (along > -2 && along < 34) dark = Math.max(dark, smooth(1 - Math.abs(across) / (1 + along * 0.2) + (noise(x / 1.7, z / 1.7) - 0.5) * 0.7, 0, 0.5) * (1 - smooth(along, 16, 34)) * smooth(along, -2, 1));
        const d = Math.hypot(x - vx, z - vz), a = Math.atan2(z - vz, x - vx);
        if (d < 9) dark = Math.max(dark, smooth(Math.sin(a * 9 + noise(d / 1.6, a * 3) * 5), 0.72, 0.98) * (1 - d / 9) * 1.3);
      }
      const k = 1 - Math.min(1, dark) * 0.86;
      return [k * 1.16, k * 1.1, k * 1.1];
    };
    const maps = surfaceMaps({ base: [206, 194, 190], spread: 22, stones: 120, pits: 90, cracks: 60, seed: 283 }, 280, phone ? 512 : 1024);
    scene.add(ground(height, maps, tint, phone));
    const rock = surfaceMaps({ base: [120, 92, 80], spread: 30, stones: 250, pits: 20, seed: 284 }, 1, 512);
    scene.add(stones(height, { count: phone ? 300 : 700, near: 1.4, far: 34, small: 0.02, big: 0.13, color: 0x70544a, sharp: true, maps: rock, seed: 4 }));
    scene.add(stones(height, { count: phone ? 120 : 260, near: 8, far: 120, small: 0.1, big: 0.9, color: 0x80665c, sharp: true, maps: rock, seed: 9 }));
    const random = rand(287), grains = phone ? 750 : 1900;
    // the jet itself and the fine sand it throws: every grain flies its own arch and comes down downwind as a thin veil
    const jets = vents.map(([x, z, tall], k) => {
      const throat = spout(scene, tall, k, phone);
      throat.mesh.position.set(x, height(x, z) - 0.2, z);
      return { x, z, tall, k, throat, dust: swarm(scene, grains, 0.16, 0x33221e, { opacity: 0.7, fog: true }), seeds: Array.from({ length: grains }, () => [random(), random() * 6.2832, Math.sqrt(random()), 0.72 + random() * 0.3]) };
    });
    tag(scene, lang === "de" ? "Gas und dunkler Sand" : "Gas and dark sand", V(-5, 19, -24), 1.6);
    mirror(renderer, scene, 0x302840, 0x806860, sun);
    return {
      bloom: [0.6, 0.6, 0.75],
      update(dt, now) {
        for (const j of jets) {
          j.throat.move(now);
          const foot = height(j.x, j.z);
          j.seeds.forEach(([seed, angle, wide, high], i) => {
            const t = (seed + now * 0.2 + j.k * 0.27) % 1, out = wide * j.tall * 0.3 * t * t, drift = t * t * 13;
            j.dust.set(i, j.x + Math.cos(angle) * out + 0.93 * drift, foot + j.tall * high * 4 * t * (1 - t), j.z + Math.sin(angle) * out + 0.36 * drift);
          });
          j.dust.done();
        }
      },
    };
  },
};

// Snow: fine grain without pebbles, soft wind drifts that catch the low light, and single crystals that glint as you move.
// Everything is worked out from the place in the world, so nothing repeats.
function snowfield(scene, height, phone, tint, seed, trail, street) {
  const maps = surfaceMaps({ base: [222, 228, 240], spread: 7, stones: 0, pits: 12, regolith: 2200, seed }, 280, phone ? 512 : 1024);
  const field = ground(height, maps, tint, phone), skin = field.material, earlier = skin.onBeforeCompile.bind(skin);
  skin.roughness = 0.72;
  skin.onBeforeCompile = (shader, renderer) => {
    earlier(shader, renderer);
    shader.vertexShader = "varying vec3 vSnow;\n" + shader.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\n vSnow = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = `varying vec3 vSnow;
      float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float drift(vec2 p) {
        float wind = p.x * 0.45 + p.y * 1.5 + sNoise(p * 0.35) * 5.0;
        float ripple = pow(0.5 + 0.5 * sin(wind * 3.1), 3.0) * smoothstep(0.35, 0.65, sNoise(p * 0.16 + 3.0));
        ripple *= mix(1.0, smoothstep(6.0, 9.0, abs(p.x)), STREET);
        return sNoise(p * vec2(0.55, 1.3)) * 0.55 + sNoise(p * vec2(1.7, 3.6) + 7.0) * 0.16 + sNoise(p * 9.0) * 0.035 + ripple * 0.14;
      }
      // footprints: left and right in turn along a slightly wandering way
      float steps(vec2 p) {
        vec2 from = vec2(-5.6, -20.0), to = vec2(1.6, 5.0), way = normalize(to - from), aside = vec2(-way.y, way.x), q = p - from;
        float along = dot(q, way), k = floor(along / 0.66);
        if (along < 0.0 || along > length(to - from)) return 0.0;
        float side = mod(k, 2.0) < 0.5 ? 0.14 : -0.14;
        vec2 d = vec2(along - (k + 0.5) * 0.66, dot(q, aside) - sin(along * 0.28) * 0.7 - side);
        return 1.0 - smoothstep(0.55, 1.15, length(d / vec2(0.17, 0.095)));
      }
    ` + shader.fragmentShader
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec2 q = vSnow.xz; float e = 0.04, h0 = drift(q) - steps(q) * STEPS;
          vec3 slope = vec3((drift(q + vec2(e, 0.0)) - steps(q + vec2(e, 0.0)) * STEPS - h0) / e, 0.0, (drift(q + vec2(0.0, e)) - steps(q + vec2(0.0, e)) * STEPS - h0) / e);
          normal = normalize(normal - (viewMatrix * vec4(slope * 0.75, 0.0)).xyz);
        }`)
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        {
          // hollows hold the blue of the sky, crests stand out white
          float lie = smoothstep(0.18, 0.62, drift(vSnow.xz));
          gl_FragColor.rgb *= mix(mix(vec3(0.74, 0.83, 1.0), vec3(0.94, 0.95, 1.0), STREET), vec3(1.1, 1.1, 1.12), lie);
          gl_FragColor.rgb *= 1.0 - steps(vSnow.xz) * STEPS * vec3(1.4, 1.25, 0.95);
          vec2 cell = floor(vSnow.xz * 38.0);
          float far = 1.0 - smoothstep(6.0, 26.0, length(cameraPosition - vSnow));
          float turn = fract(sHash(cell + 3.0) + dot(normalize(cameraPosition - vSnow).xz, vec2(5.0, 7.0)));
          gl_FragColor.rgb += vec3(0.9, 0.95, 1.0) * step(0.965, sHash(cell)) * smoothstep(0.86, 1.0, turn) * far * 0.9;
        }`);
  };
  skin.defines = { ...skin.defines, STEPS: trail ? "0.3" : "0.0", STREET: street ? "1.0" : "0.0" };
  skin.customProgramCacheKey = () => (trail ? "snow-trail" : street ? "snow-street" : "snow");
  scene.add(field);
}

// ---- northern lights
export const aurora = {
  id: "aurora", gravity: 9.81, speed: 2.4, reach: 36, pitch: 0.26, look: V(0, 24, -60),
  spots: [[0, -6, 3], [-9, -9, 3.5], [8, -14, 4]],
  exposure: 1.1,
  // long drifts the wind has laid across the field, steep on one side
  height: heightOf({ seed: 291, rough: 0.3, bumps: 30, hills: 22, radius: 6371000, shape: (x, z, h) => {
    const wind = x * 0.22 + z * 0.62 + noise(x / 9, z / 9) * 5;
    return h + Math.pow(0.5 + 0.5 * Math.sin(wind + Math.sin(wind) * 0.6), 2.5) * 0.55 * smooth(noise(x / 16 + 3, z / 16), 0.3, 0.7);
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.26 }, { x: 0, z: 6, yaw: 0.1, pitch: 0.45 }, { x: 0, z: 4, yaw: -0.3, pitch: 0.75 }, { x: -2, z: -8, yaw: 0.3, pitch: 0.14 }],
  text: {
    de: { title: "Polarlicht im Schnee", landing: "Eine klare Winternacht hoch im Norden.", note: "Das Licht beginnt rund 100 km über dir, dort, wo fast schon der Weltraum ist.", jumped: "Etwa 40 cm, wie zu Hause.",
      spots: [["Grün", "Teilchen von der Sonne treffen Sauerstoff. Er leuchtet grün, etwa 100 bis 200 km hoch."], ["Rot und Violett", "Ganz oben leuchtet Sauerstoff rot, unten färbt Stickstoff die Säume blau und rosa."], ["Ein Schutzschild", "Das Magnetfeld der Erde lenkt die Teilchen zu den Polen. Sonst träfen sie uns überall."]] },
    en: { title: "Northern lights in the snow", landing: "A clear winter night far in the north.", note: "The light begins some 100 km above you, where space almost starts.", jumped: "About 40 cm, as at home.",
      spots: [["Green", "Particles from the Sun hit oxygen. It glows green, about 100 to 200 km up."], ["Red and violet", "High up oxygen glows red, lower down nitrogen edges the curtains blue and pink."], ["A shield", "The Earth's magnetic field steers the particles to the poles. Otherwise they would strike everywhere."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, height, lang } = ctx;
    scene.add(stars(phone ? 3000 : 5000));
    scene.fog = new THREE.FogExp2(0x0a1622, 0.0045);
    const glowLight = new THREE.HemisphereLight(0x50ffb0, 0x182838, 0.45);
    const moon = new THREE.DirectionalLight(0xb8ccf0, 1.5);
    moon.position.set(60, 22, 10);
    scene.add(glowLight, moon);
    snowfield(scene, height, phone, (x, z) => [0.9, 0.95, 1.03], 293, true);
    // three curtains: rays that wander and fold, green below, red above
    const curtains = [[-210, 60, 0.0, 1], [-330, 105, 2.3, 0.7], [-150, 140, 4.7, 0.45]].map(([z, y, seed, strength]) => {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(900, 190, 200, 1), new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uStrength: { value: strength } },
        vertexShader: `uniform float uTime, uSeed; varying vec2 vUv;
          void main() { vUv = uv; vec3 p = position; p.z += sin(p.x * 0.012 + uTime * 0.09 + uSeed) * 55.0 + sin(p.x * 0.033 - uTime * 0.14) * 18.0; p.y += sin(p.x * 0.009 + uSeed * 2.0 + uTime * 0.05) * 30.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `uniform float uTime, uSeed, uStrength; varying vec2 vUv;
          float h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
          float n(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
          void main() {
            float x = vUv.x * 90.0 + uSeed * 11.0 + sin(vUv.x * 17.0 + uTime * 0.2) * 1.6;
            float ray = 0.35 + 0.75 * n(x * 1.3 + uTime * 0.35) * n(x * 0.37 - uTime * 0.13) * 2.0 + 0.3 * n(x * 4.0 + uTime * 0.8);
            float y = vUv.y + (n(x * 0.21 + uTime * 0.11) - 0.5) * 0.22;
            float low = smoothstep(0.02, 0.13, y), tall = exp(-max(y - 0.13, 0.0) * 4.2);
            vec3 col = mix(vec3(0.15, 1.0, 0.45), vec3(0.75, 0.12, 0.5), smoothstep(0.3, 0.75, y));
            col = mix(vec3(0.45, 0.3, 1.0), col, smoothstep(0.05, 0.15, y));
            float ends = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
            gl_FragColor = vec4(col * ray * low * tall * ends * uStrength * 0.5 * smoothstep(1.0, 0.8, vUv.y), 1.0);
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      }));
      sheet.position.set(0, y + 40, z);
      sheet.frustumCulled = false;
      scene.add(sheet);
      return sheet;
    });
    // spruces heavy with snow, and a cabin with a lit window
    const random = rand(297);
    const green = new THREE.MeshStandardMaterial({ color: 0x0c1a18, roughness: 1 }), snow = new THREE.MeshStandardMaterial({ color: 0x8fa4bc, roughness: 0.95 });
    // one bough tier and its snow, shared by all trees: a ragged skirt of branches that droop at their tips
    const skirt = (from, to, sag) => {
      const g = new THREE.ConeGeometry(1, 1, 22, 3, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const up = p.getY(i) + 0.5, angle = Math.atan2(p.getZ(i), p.getX(i)), tip = Math.cos(angle * 11) * 0.5 + 0.5;
        const reach = 1 + (tip - 0.5) * 0.55 * (1 - up);
        p.setXYZ(i, p.getX(i) * reach, from + up * (to - from) - tip * sag * (1 - up), p.getZ(i) * reach);
      }
      g.computeVertexNormals();
      return g;
    };
    const tiers_ = { bough: skirt(-0.5, 0.5, 0.16), cap: skirt(-0.22, 0.54, 0.05).scale(0.8, 1, 0.8), trunk: new THREE.CylinderGeometry(0.6, 1, 1, 8).translate(0, 0.5, 0) };
    for (let i = 0; i < (phone ? 110 : 220); i++) {
      const a = random() * 6.2832, d = 26 + random() ** 1.4 * 150, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.abs(x) < 13 && z < 0) continue;
      const tree = new THREE.Group(), size = 3 + random() * 6;
      const tiers = 9;
      tree.add(new THREE.Mesh(tiers_.trunk, green));
      for (let k = 0; k < tiers; k++) {
        const w = size * (0.3 - k * 0.03) * (0.85 + random() * 0.3), y = size * (0.16 + k * 0.095);
        const bough = new THREE.Mesh(tiers_.bough, green), cap = new THREE.Mesh(tiers_.cap, snow);
        bough.scale.set(w, size * 0.19, w), cap.scale.set(w, size * 0.19, w);
        bough.position.y = cap.position.y = y;
        bough.rotation.y = cap.rotation.y = random() * 6.3;
        tree.add(bough, cap);
      }
      tree.children[0].scale.set(size * 0.03, size * 0.4, size * 0.03);
      tree.position.set(x, height(x, z) - 0.1, z);
      scene.add(tree);
    }
    // soft mounds the wind has piled up, half sunk into the field
    const mound = new THREE.SphereGeometry(1, 40, 20), banks = new THREE.InstancedMesh(mound, new THREE.MeshStandardMaterial({ color: 0xb4c2d8, roughness: 0.75 }), phone ? 60 : 110), seat = new THREE.Object3D();
    for (let i = 0; i < banks.count; i++) {
      const a = random() * 6.2832, d = 9 + random() ** 1.3 * 70, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 0.6 + random() * 2.4;
      seat.position.set(x, height(x, z) - w * 0.09, z);
      seat.scale.set(w * (1.2 + random()), w * 0.2, w * 0.7);
      seat.rotation.y = 0.4 + random() * 0.5;
      seat.updateMatrix();
      banks.setMatrixAt(i, seat.matrix);
    }
    banks.receiveShadow = true;
    scene.add(banks);
    const cabin = new THREE.Group(), m = materials(), p = parts(cabin);
    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.9 });
    for (let k = 0; k < 7; k++) p.cyl(0.19, 0.19, 4.6, wood, [0, 0.2 + k * 0.34, 1.6], [0, 0, Math.PI / 2], 10);
    p.box(4.2, 2.3, 3, wood, [0, 1.15, 0]);
    for (const s of [-1, 1]) p.box(4.9, 0.28, 2.35, snow, [0, 2.95, s * 0.95], [s * 0.6, 0, 0]);
    const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.55) });
    for (const x of [-1.1, 1.1]) p.box(0.7, 0.6, 0.06, warm, [x, 1.3, 1.82]), p.box(0.05, 0.6, 0.09, wood, [x, 1.3, 1.83]);
    cabin.position.set(-7.5, height(-7.5, -23) - 0.05, -23);
    cabin.rotation.y = 0.45;
    scene.add(cabin);
    const window_ = new THREE.PointLight(0xff9a40, 40, 22, 1.7);
    window_.position.set(-6.5, height(-7.5, -23) + 1.3, -20);
    scene.add(window_);
    tag(scene, lang === "de" ? "Etwa 100 bis 300 km hoch" : "About 100 to 300 km up", V(8, 27, -52), 2.6);
    mirror(renderer, scene, 0x103028, 0x8090a8, V(0, 1, 0));
    return {
      bloom: [0.45, 0.6, 0.72],
      update(dt, now) {
        curtains.forEach((c) => (c.material.uniforms.uTime.value = now));
        glowLight.intensity = 0.4 + 0.2 * Math.sin(now * 0.6) * Math.sin(now * 0.23);
      },
    };
  },
};

// a glowing young world of rock: plates of dark crust floating on magma, glowing seams of every width between them,
// open seas of melt that churn, and the haze of boiled rock round the edge. melt: how much of it is still liquid
function magma(radius, seed, melt = 0.5) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 1 }, uSeed: { value: seed }, uMelt: { value: melt }, uSun: { value: V(-0.8, 0.3, 0.5).normalize() } },
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      uniform float uTime, uHeat, uSeed, uMelt; uniform vec3 uSun; varying vec3 vP, vN, vW;
      float h(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float f(vec3 p) { return n(p) * 0.5 + n(p * 2.1) * 0.26 + n(p * 4.3) * 0.13 + n(p * 9.0) * 0.07 + n(p * 19.0) * 0.04; }
      // the plates: how near we are to the border between two of them
      vec2 plates(vec3 p) {
        vec3 i = floor(p), r = fract(p); float near = 8.0, next = 8.0, which = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 c = vec3(x, y, z), at = c + vec3(h(i + c), h(i + c + 19.0), h(i + c + 47.0)) - r;
          float d = dot(at, at);
          if (d < near) { next = near; near = d; which = h(i + c + 71.0); } else if (d < next) next = d;
        }
        return vec2(sqrt(next) - sqrt(near), which);
      }
      vec3 heat(float t) { t = clamp(t, 0.0, 1.0);
        vec3 c = mix(vec3(0.16, 0.008, 0.0), vec3(0.95, 0.13, 0.01), smoothstep(0.0, 0.45, t));
        c = mix(c, vec3(1.35, 0.55, 0.06), smoothstep(0.45, 0.75, t));
        return mix(c, vec3(1.6, 1.25, 0.7), smoothstep(0.78, 1.0, t)); }
      void main() {
        vec3 p = vP * 3.0 + uSeed;
        vec3 warp = vec3(f(p * 1.3 + uTime * 0.015), f(p * 1.3 + 31.0), f(p * 1.3 + 57.0)) - 0.5;
        float sea = smoothstep(0.72 - uMelt * 0.22, 0.8 - uMelt * 0.14, f(vP * 1.6 + uSeed + warp * 1.4));
        vec2 big = plates(p * 1.25 + warp * 2.2), small_ = plates(p * 4.2 + warp * 3.0);
        float wide = 0.02 + f(p * 2.7) * 0.11 * uMelt * 2.0;
        float seam = 1.0 - smoothstep(0.0, wide, big.x), fine = (1.0 - smoothstep(0.0, 0.07, small_.x)) * smoothstep(0.38, 0.7, f(p * 1.9 + 7.0));
        float flow = f(p * 3.4 + warp * 3.0 - vec3(0.0, uTime * 0.05, 0.0));
        // the crust, lumpy and lit by the Sun; its relief is taken from the noise beside each point
        float e = 0.02, h0 = f(p * 5.0);
        vec3 slope = vec3(f((p + vec3(e, 0.0, 0.0)) * 5.0), f((p + vec3(0.0, e, 0.0)) * 5.0), f((p + vec3(0.0, 0.0, e)) * 5.0)) - h0;
        vec3 normal = normalize(vN - slope * 2.6);
        float day = max(dot(normal, uSun), 0.0) * smoothstep(-0.15, 0.25, dot(vN, uSun));
        vec3 stone = mix(vec3(0.055, 0.042, 0.038), vec3(0.2, 0.16, 0.135), f(p * 6.0) * 0.6 + big.y * 0.55);
        vec3 rock = stone * (0.22 + day * 2.1);
        // warm rock next to a seam glows dully
        rock += heat(0.12) * (1.0 - smoothstep(0.0, wide * 4.0, big.x)) * 0.55 * uHeat;
        float glow = max(seam * (0.45 + flow * 0.75), fine * (0.25 + flow * 0.45));
        vec3 colour = mix(rock, heat(glow * uHeat), smoothstep(0.02, 0.5, glow));
        // open seas of melt: dark skins drifting on bright liquid
        vec2 skin = plates(p * 3.0 + warp * 5.0 + uTime * 0.02);
        vec3 liquid = heat((0.35 + flow * 0.62 + (1.0 - smoothstep(0.0, 0.16, skin.x)) * 0.3 - smoothstep(0.55, 0.9, skin.y) * 0.3) * uHeat);
        colour = mix(colour, liquid, sea);
        float rim = pow(1.0 - clamp(abs(dot(normalize(cameraPosition - vW), vN)), 0.0, 1.0), 3.0);
        colour += vec3(1.0, 0.36, 0.1) * rim * (0.25 + 0.5 * uMelt) * uHeat;
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 96), material);
}

export const moonbirth = {
  id: "moonbirth", watch: true, brisk: true, period: 56, exposure: 1.05,
  text: {
    de: { title: "Die Geburt des Mondes", story: [[0, "Vor 4,5 Milliarden Jahren", "Die junge Erde glüht. Ein Körper etwa so groß wie der Mars rast auf sie zu: Theia."], [14, "Der Einschlag", "Sie treffen sich schräg. Gestein verdampft, und der Stoß dreht die Erde viel schneller: Ein Tag dauert wohl nur noch etwa 5 Stunden."], [28, "Ein glühender Ring", "Die Trümmer kreisen um die Erde. So die führende Theorie; bewiesen ist sie nicht."], [42, "Der Mond", "Aus dem Ring ballt er sich. Vielleicht in Jahren, vielleicht schon in wenigen Stunden."]] },
    en: { title: "The birth of the Moon", story: [[0, "4.5 billion years ago", "The young Earth glows. A body about the size of Mars races towards it: Theia."], [14, "The impact", "They meet at a slant. Rock turns to vapour, and the blow spins the Earth much faster: a day probably lasts only about 5 hours."], [28, "A glowing ring", "The rubble circles the Earth. This is the leading theory; it is not proven."], [42, "The Moon", "It gathers out of the ring. Perhaps in years, perhaps within mere hours."]] },
  },
  build(ctx) {
    const { scene, phone, lang } = ctx;
    scene.add(stars(phone ? 3000 : 5000));
    const earth = magma(10, 3, 0.62), theia = magma(5.3, 9, 0.16), moon = magma(2.8, 17, 0.8);
    // the rubble has a body: thousands of sparks, hundreds of tumbling rocks still glowing in their cracks, and clouds of rock vapour
    const chunks = phone ? 420 : 900, puffs = phone ? 90 : 150;
    const lump = new THREE.IcosahedronGeometry(1, 2), lp = lump.attributes.position, lv = V(0, 0, 0);
    for (let i = 0; i < lp.count; i++) {
      lv.fromBufferAttribute(lp, i);
      lv.multiplyScalar(0.55 + noise(lv.x * 2.1 + lv.z, lv.y * 2.1) * 0.8 + noise(lv.x * 6, lv.z * 6 + lv.y * 4) * 0.3);
      lp.setXYZ(i, lv.x, lv.y, lv.z);
    }
    lump.computeVertexNormals();
    const rocks = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3a1004, roughness: 0.85, metalness: 0, flatShading: true }), chunks);
    const pick = rand(307), tint = new THREE.Color(), seat = new THREE.Object3D();
    const size = Array.from({ length: chunks }, () => 0.1 + pick() ** 4 * 0.85);
    for (let i = 0; i < chunks; i++) rocks.setColorAt(i, pick() < 0.3 ? tint.setRGB(1, 0.36, 0.08) : tint.setRGB(0.2, 0.13, 0.11).multiplyScalar(0.6 + pick()));
    rocks.frustumCulled = false;
    const sunlight = new THREE.DirectionalLight(0xfff0e0, 2.6);
    sunlight.position.set(-30, 40, 60);
    const smoke = puffMap(), vapour = Array.from({ length: puffs }, () => {
      const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: smoke, color: new THREE.Color().setHSL(0.03 + pick() * 0.05, 0.9, 0.42 + pick() * 0.16), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, rotation: pick() * 6.3 }));
      cloud.userData = { big: 2.5 + pick() * 5.5, spin: (pick() - 0.5) * 0.3 };
      scene.add(cloud);
      return cloud;
    });
    scene.add(rocks, sunlight, new THREE.AmbientLight(0x604038, 0.7));
    const flash = light(1, "rgba(255,255,255,1)", "rgba(255,120,40,0)", "rgba(255,200,110,0.6)");
    const haze = light(34, "rgba(255,120,40,0.35)");
    scene.add(haze, earth, theia, moon, flash);
    const random = rand(303), n = phone ? 2500 : 6000;
    const bits = swarm(scene, n, 0.3, 0xff8030, { glowing: true, opacity: 0.7 });
    const hot = swarm(scene, Math.floor(n / 4), 0.44, 0xffd080, { glowing: true, opacity: 0.6 });
    const seeds = Array.from({ length: n + Math.floor(n / 4) }, () => ({ r: 13 + random() ** 0.8 * 16, a: random() * 6.2832, y: random() - 0.5, speed: 0.6 + random() * 0.8, out: V(random() - 0.2, (random() - 0.5) * 0.7, random() - 0.5).normalize(), v: 0.4 + random() }));
    const names = [tag(scene, lang === "de" ? "Junge Erde" : "Young Earth", V(0, -13, 0), 2.4), tag(scene, "Theia", V(0, 0, 0), 2.4), tag(scene, lang === "de" ? "Der junge Mond" : "The young Moon", V(0, 0, 0), 2.4)];
    const HIT = 15, p = V(0, 0, 0), spot = V(0, 0, 0), meet = V(11.5, 4.2, 6);
    return {
      bloom: [0.55, 0.45, 0.85],
      watch(now, cam) {
        const t = now % 56;
        earth.material.uniforms.uTime.value = theia.material.uniforms.uTime.value = moon.material.uniforms.uTime.value = now;
        const after = smooth(t, HIT, HIT + 2.5), tip = after * 0.41;
        earth.rotation.order = "ZYX";
        earth.rotation.set(0, t * 0.12 + Math.max(0, t - HIT) * 0.95, tip);
        // and a small shove: the Earth gives way a little under the blow
        earth.position.copy(meet).multiplyScalar(-0.09 * smooth(t, HIT, HIT + 0.7) * (1 - smooth(t, HIT + 1.5, HIT + 9)));
        const k = Math.min(1, t / HIT);
        theia.position.set(62, 22, 8).lerp(meet, k * k * 0.5 + k * 0.5);
        theia.visible = t < HIT + 0.6;
        theia.scale.setScalar(t < HIT ? 1 : Math.max(0, 1 - (t - HIT) / 0.6));
        theia.rotation.y = now * 0.3;
        earth.material.uniforms.uHeat.value = 0.8 + 0.55 * smooth(t, HIT, HIT + 0.6) * (1 - smooth(t, 24, 52) * 0.7);
        const boom = t > HIT ? Math.exp(-(t - HIT) * 1.1) : 0;
        flash.position.copy(meet).multiplyScalar(0.92);
        flash.scale.setScalar(1 + boom * 30);
        flash.visible = boom > 0.01;
        const born = smooth(t, 36, 46);
        const ma = -0.38 - (t - 50) * 0.02;
        moon.position.set(Math.cos(ma) * 24, 1.2, Math.sin(ma) * 24);
        moon.scale.setScalar(0.05 + born * 0.95);
        moon.visible = born > 0;
        const all = [bits, hot];
        seeds.forEach((s, i) => {
          const set = i < n ? 0 : 1, j = i < n ? i : i - n;
          const age = t - HIT;
          const rock = i < chunks ? i : -1, puff = i >= chunks && i < chunks + puffs ? vapour[i - chunks] : null;
          if (age < 0) {
            if (rock >= 0) rocks.setMatrixAt(rock, seat.matrix.makeScale(0, 0, 0));
            if (puff) puff.material.opacity = 0;
            return all[set].set(j, 0, -900, 0);
          }
          // flung out from the wound, then drawn into the flat ring round the Earth
          const ring = smooth(age, 2 + s.v, 14 + s.v);
          p.copy(meet).addScaledVector(s.out, age * (4 + s.v * 9) * (1 - ring * 0.5));
          const a = s.a + (age * s.speed * 3.2) / Math.sqrt(s.r);
          spot.set(Math.cos(a) * s.r, s.y * (0.4 + (s.r - 13) * 0.06), Math.sin(a) * s.r);
          p.lerp(spot, ring);
          // what comes near the new Moon joins it
          if (born > 0) p.lerp(moon.position, born * Math.max(0, 1 - p.distanceTo(moon.position) / 16));
          all[set].set(j, p.x, p.y, p.z);
          if (rock >= 0) {
            seat.position.copy(p);
            seat.rotation.set(now * s.speed + s.a, now * s.v * 0.7, s.a);
            seat.scale.setScalar(size[rock] * smooth(age, 0, 0.8) * (born > 0 ? Math.min(1, p.distanceTo(moon.position) / 5) : 1));
            seat.updateMatrix();
            rocks.setMatrixAt(rock, seat.matrix);
          }
          if (puff) {
            puff.position.copy(p);
            puff.material.opacity = smooth(age, 0.2, 2.5) * (1 - smooth(t, 30, 52) * 0.85) * 0.17;
            puff.material.rotation += puff.userData.spin * 0.01;
            puff.scale.setScalar(puff.userData.big * (0.4 + smooth(age, 0, 9) * 0.6));
          }
        });
        rocks.instanceMatrix.needsUpdate = true;
        bits.done();
        hot.done();
        bits.points.material.opacity = 0.7 - smooth(t, 44, 55) * 0.45;
        names[0].visible = t < 10;
        names[1].visible = t < 12;
        names[1].position.copy(theia.position).y -= 8;
        names[2].visible = t > 44;
        names[2].position.copy(moon.position).y -= 4.6;
        const around = 0.25 + t * 0.012, far = (cam.aspect < 1 ? 82 : 60) - smooth(t, 6, HIT) * 14 + smooth(t, 18, 34) * 22;
        cam.position.set(Math.sin(around) * far, 14 + smooth(t, 20, 34) * 18, Math.cos(around) * far);
        cam.lookAt(10 * (1 - smooth(t, 8, 26)), 0, 0);
      },
    };
  },
};

// a billow of smoke for one particle: many soft balls, light above and dark below, so that the cloud has body
function puffMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d"), random = rand(319);
  for (let i = 0; i < 90; i++) {
    const a = random() * 6.2832, d = Math.sqrt(random()) * 74, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 18 + random() * 34;
    const v = Math.round(130 + 125 * Math.max(0, 1 - (y - 50) / 160));
    const soft = g.createRadialGradient(x - r * 0.2, y - r * 0.3, 0, x, y, r);
    soft.addColorStop(0, `rgba(${v},${v},${v},0.55)`);
    soft.addColorStop(0.7, `rgba(${v - 40},${v - 40},${v - 40},0.22)`);
    soft.addColorStop(1, "rgba(80,80,80,0)");
    g.fillStyle = soft;
    g.beginPath();
    g.arc(x, y, r, 0, 6.2832);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// splinters of window glass: thin ragged triangles that fly, turn, fall and come to rest on the ground
function shatter(scene, windows, random, phone) {
  const pane = new THREE.BufferGeometry();
  pane.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.35, 0, 0.6, -0.15, 0, -0.1, 0.65, 0], 3));
  pane.computeVertexNormals();
  const n = phone ? 700 : 1600;
  const mesh = new THREE.InstancedMesh(pane, new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.04, metalness: 0.9, emissive: 0x2a4860, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), n);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const bits = Array.from({ length: n }, () => ({ w: windows[Math.floor(random() * windows.length)], y: random(), z: random() - 0.5, v: 1.5 + random() * 6, up: random() * 3, s: 0.07 + random() ** 3 * 0.42, a: random() * 6, b: random() * 6, turn: 4 + random() * 9 }));
  const o = new THREE.Object3D();
  return (bang, height) => {
    mesh.visible = bang > 0 && bang < 13;
    if (!mesh.visible) return;
    bits.forEach((g, i) => {
      const from = g.w.foot + 1 + g.y * (g.w.tall - 2);
      // when it lands: from + up*t - 4.9t² = the ground
      const floor = height(g.w.x - g.w.side * g.v, g.w.z) + 0.04;
      const land = (g.up + Math.sqrt(g.up * g.up + 19.6 * Math.max(0, from - floor))) / 9.8, t = Math.min(bang, land);
      o.position.set(g.w.x - g.w.side * g.v * Math.min(t, 1.4), Math.max(floor, from + g.up * t - 4.9 * t * t), g.w.z + g.z * 10 + g.z * t * 3);
      if (bang < land) o.rotation.set(g.a + t * g.turn, g.b + t * g.turn * 0.7, t * 2);
      else o.rotation.set(-Math.PI / 2 + Math.sin(g.a) * 0.2, 0, g.b);
      o.scale.setScalar(g.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// jagged cracks and teeth of glass in the near windows
function fissures(scene, windows, random) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.strokeStyle = "rgba(225,240,255,0.95)";
  for (let i = 0; i < 13; i++) {
    let x = 128, y = 128, a = (i / 13) * 6.2832 + random() * 0.4;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      a += (random() - 0.5) * 0.8;
      x += Math.cos(a) * (18 + random() * 20), y += Math.sin(a) * (18 + random() * 20);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.lineWidth = 1.5;
  for (const r of [34, 68]) {
    g.beginPath();
    for (let i = 0; i <= 13; i++) g.lineTo(128 + Math.cos((i / 13) * 6.2832) * r * (0.8 + random() * 0.4), 128 + Math.sin((i / 13) * 6.2832) * r * (0.8 + random() * 0.4));
    g.stroke();
  }
  const list = [];
  for (const w of windows)
    for (let f = 0; f < w.floors; f++)
      for (const col of [0, 1, 2, 3, 4, 5]) if (random() < 0.45) list.push([w.x - w.side * 0.02 + w.side * 0.03, w.foot + w.tall - (f + 0.5) * (w.tall / w.floors), w.z + 6.3 - (col + 0.5) * 2.1, w.side, w.tall / w.floors]);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, side, high], i) => {
    o.position.set(x - side * 0.05, y, z);
    o.rotation.y = -side * Math.PI / 2;
    o.scale.set(1.2, high * 0.6, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

// ---- Chelyabinsk, 15 February 2013, a quarter past nine in the morning
// a meteor's stone: broken and dark, glowing on the side that meets the air (it flies towards -x and down)
function fireStone(size, seed) {
  const shape = new THREE.IcosahedronGeometry(1, 4), at = shape.attributes.position, v = V(0, 0, 0), colours = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize();
    const r = 0.65 + noise(v.x * 2 + seed, v.y * 2 + v.z) * 0.6 + noise(v.z * 6, v.x * 6 - v.y * 5 + seed) * 0.22;
    at.setXYZ(i, v.x * r * 1.25, v.y * r, v.z * r * 0.9);
    const hot = Math.max(smooth(noise(v.x * 7 + seed, v.y * 7 + v.z * 5), 0.66, 0.82), smooth(-v.x, 0.25, 0.95));
    colours.set([0.07 + hot * 2.2, 0.035 + hot * 1.3, 0.025 + hot * 0.55], i * 3);
  }
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }));
  mesh.scale.setScalar(1);
  shape.scale(size, size, size);
  return mesh;
}

// the thin bright ring the burst throws out
function ringMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d"), soft = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  soft.addColorStop(0.6, "rgba(255,240,220,0)");
  soft.addColorStop(0.82, "rgba(255,240,220,0.9)");
  soft.addColorStop(0.9, "rgba(255,190,130,0.3)");
  soft.addColorStop(1, "rgba(255,160,100,0)");
  g.fillStyle = soft;
  g.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// the bang, made on the device: a hard crack, a long low rumble and the tinkle of falling glass
let speaker = null;
function bang_() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return () => {};
  speaker ??= new Audio();
  const wake = () => speaker.resume?.();
  wake();
  document.addEventListener("touchend", wake, { once: true, capture: true });
  let done = false;
  const noiseOf = (seconds, shape) => {
    const buffer = speaker.createBuffer(1, Math.ceil(speaker.sampleRate * seconds), speaker.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / speaker.sampleRate);
    return buffer;
  };
  const play = (buffer, type, frequency, volume, when) => {
    const source = speaker.createBufferSource(), filter = speaker.createBiquadFilter(), gain = speaker.createGain();
    source.buffer = buffer;
    filter.type = type;
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(speaker.destination);
    source.start(speaker.currentTime + when);
  };
  return (bang) => {
    if (bang < 0) return void (done = false);
    if (done || bang > 0.5) return;
    done = true;
    play(noiseOf(0.5, (t) => Math.exp(-t * 14)), "lowpass", 4200, 0.9, 0);
    play(noiseOf(3.2, (t) => Math.exp(-t * 1.3) * (1 + 0.5 * Math.sin(t * 17))), "lowpass", 160, 1, 0.03);
    play(noiseOf(2.2, (t) => (Math.random() < 0.004 ? 6 : 0.25) * Math.exp(-t * 2.2)), "highpass", 3200, 0.35, 0.25);
  };
}

export const chelyabinsk = {
  id: "chelyabinsk", watch: true, brisk: true, period: 48,
  height: heightOf({ seed: 331, rough: 0.2, bumps: 20, radius: 6371000 }),
  text: {
    de: { title: "Tscheljabinsk: der Blitz am Morgen", story: [[0, "15. Februar 2013", "Ein kalter, klarer Morgen in einer Stadt am Ural. Niemand hat etwas kommen sehen."], [11, "Heller als die Sonne", "Ein Stein von etwa 19 m rast in die Lufthülle und zerplatzt rund 25 km hoch."], [24, "Dann die Stille", "Eine weiße Spur steht am Himmel. Viele gehen ans Fenster, um zu schauen."], [33, "Dann der Knall", "Erst nach Minuten kommt die Druckwelle. Scheiben bersten, rund 1.500 Menschen werden verletzt."]] },
    en: { title: "Chelyabinsk: the flash in the morning", story: [[0, "15 February 2013", "A cold clear morning in a city by the Urals. No one saw it coming."], [11, "Brighter than the Sun", "A rock about 19 m across tears into the air and bursts some 25 km up."], [24, "Then silence", "A white trail stands in the sky. Many go to the window to look."], [33, "Then the bang", "Only minutes later comes the blast. Windows burst, about 1,500 people are hurt."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, height, lang } = ctx;
    const sun = V(0.75, 0.16, -0.3).normalize();
    const sky = airSky({ low: 0xf6c49a, mid: 0x93b0d6, top: 0x3a5c94, halo: 0xffb878, sun, tight: 18, disc: 0.006, clouds: 0.3 });
    scene.add(sky);
    scene.fog = new THREE.FogExp2(0xd6c4bc, 0.0046);
    const fill = new THREE.HemisphereLight(0xd2dcf0, 0x8a7a70, 0.75);
    scene.add(fill);
    sunLight(scene, sun, 0xffc890, 2.9, phone, 50);
    // packed snow on the street with two darker pairs of ruts, clean snow beside it
    snowfield(scene, height, phone, (x, z) => {
      const road = smooth(7.6 - Math.abs(x), 0, 1.6);
      const rut = Math.max(0, 1 - Math.abs(Math.abs(Math.abs(x) - 2.6) - 0.8) / 0.34) * road;
      // packed and trodden: patchy, a little brown with grit, the two pairs of ruts soft at their edges
      const patchy = noise(x / 1.7, z / 3.1) * 0.6 + noise(x / 0.45, z / 0.9) * 0.4, grit = rut * noise(x / 0.3, z / 2.2);
      const k = 1.14 - road * (0.04 + patchy * 0.12) - rut * 0.06 - grit * 0.09;
      return [k * 1.09, k * 1.01, k * (0.95 - road * 0.02)];
    }, 333, false, true);
    // the street: blocks of flats, cars, birches, people, snow and the works at the far end
    const random = rand(337);
    const windows = blocks(scene, height, random), holes = broken(scene, windows, random);
    cars(scene, height, random, phone);
    const trees = birches(scene, height, random, phone), folk = people(scene, height, random, phone), steam = skyline(scene, height, random);
    heaps(scene, height, random, phone);
    for (const thing of [...folk, ...trees]) thing.traverse((o) => (o.castShadow = true));
    const vents_ = [[-6.6, -16], [6.8, -30], [-6.4, -52], [3.5, -74]];
    const steamMap = puffMap();
    const vapour = vents_.flatMap(([x, z]) => Array.from({ length: phone ? 7 : 12 }, (_, i, all) => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamMap, color: 0xf4e4dc, transparent: true, depthWrite: false }));
      scene.add(puff);
      return { puff, x, z, lag: i / (phone ? 7 : 12) };
    }));
    const breath = folk.flatMap((who, i) => [0, 0.09, 0.18].map((part) => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamMap, color: 0xf2f4fa, transparent: true, depthWrite: false }));
      scene.add(puff);
      return { puff, who, lag: i * 0.37 + part };
    }));
    const powder = swarm(scene, phone ? 350 : 800, 0.55, 0xffffff, { opacity: 0.5 });
    const flakes = Array.from({ length: powder.at.length / 3 }, () => ({ w: windows[Math.floor(random() * windows.length)], a: random() - 0.5, b: random(), c: random() }));
    const post = new THREE.MeshStandardMaterial({ color: 0x404858, roughness: 0.6, metalness: 0.6 });
    for (let i = -4; i < 7; i++)
      for (const side of [-1, 1]) {
        const x = side * 7.4, z = -6 - i * 14, y = height(x, z) - 0.2;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), post);
        pole.position.set(x, y + 2.6, z);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), post);
        arm.position.set(x - side * 0.45, y + 5.15, z);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.24), post);
        lamp.position.set(x - side * 0.95, y + 5.1, z);
        scene.add(pole, arm, lamp);
      }
    const HIT = 14;
    const start = V(330, 250, -620), burst = V(10, 225, -640), end = V(-200, 130, -660);
    const head = light(26, "rgba(255,255,255,1)", "rgba(255,170,90,0)", "rgba(255,230,180,0.75)");
    // the stone itself: dark, broken, its front glowing white hot; behind it a tongue of burning air
    const stone = fireStone(3.2, 5);
    const tongue = Array.from({ length: phone ? 34 : 56 }, (_, i) => {
      const k = i / (phone ? 34 : 56);
      const flame = light(1, `rgba(255,${Math.round(240 - k * 190)},${Math.round(210 - k * 200)},${(0.85 - k * 0.6).toFixed(2)})`, "rgba(120,20,0,0)");
      flame.material.blending = THREE.NormalBlending; // on a bright sky added light would only turn white
      flame.userData = { k, flicker: random() * 6.3, off: V(random() - 0.5, random() - 0.5, random() - 0.5) };
      scene.add(flame);
      return flame;
    });
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringMap(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const boomSound = bang_();
    scene.add(stone, ring);
    // the blast itself: snow torn off the street and the roofs, a white wall that comes up the road
    const wallN = phone ? 130 : 250, storm = billows(scene, wallN, { sun, sunColour: 0xffd8b0, sky: 0xa8b8d8, below: 0x9098a8 });
    storm.all.forEach((o, i) => ((o.own = [random(), random(), random()]), (o.z0 = 45 - (i / wallN) * 141)));
    // afterwards every alarm in the street goes off
    const alarms = scene.children.filter((o) => o.userData.car).flatMap((g) => [-1, 1].map((s) => {
      const lamp = light(1.5, "rgba(255,220,150,1)", "rgba(255,120,0,0)", "rgba(255,160,30,0.6)");
      lamp.position.copy(V(2.3, 0.72, s * 0.78).applyEuler(g.rotation).add(g.position));
      lamp.userData.lag = (g.position.z * 0.37) % 1;
      scene.add(lamp);
      return lamp;
    }));
    const pieces = Array.from({ length: 7 }, () => {
      const piece = light(12 + random() * 14, "rgba(255,245,225,1)", "rgba(255,120,40,0)", "rgba(255,180,90,0.7)");
      const rock = fireStone(0.8 + random() * 0.9, 11 + Math.floor(random() * 50));
      scene.add(piece, rock);
      return { piece, rock, lag: random() * 0.08, up: (random() - 0.5) * 60, along: 0.85 + random() * 0.3 };
    });
    const bolide = new THREE.DirectionalLight(0xfff0d8, 0);
    bolide.castShadow = true;
    bolide.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    Object.assign(bolide.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
    bolide.target.position.set(0, 0, -30);
    scene.add(bolide, bolide.target);
    const flash = light(1, "rgba(255,255,255,1)", "rgba(255,230,190,0)", "rgba(255,248,230,0.7)");
    scene.add(head, flash);
    const smoke = smokeTrail({ start, burst, end, share: 0.62, sun, phone });
    scene.add(smoke);
    for (let i = 0; i < (phone ? 2700 : 5400); i++) random(); // (what comes after keeps its place)
    // the panes burst into real pieces that tumble, fall and stay lying on the snow; the frames keep their jagged remains
    const glass = shatter(scene, windows, random, phone), cracks = fissures(scene, windows, random);
    mirror(renderer, scene, 0x7090c0, 0xb0b8c8, sun);
    const at = V(0, 0, 0);
    const path = (u) => (u < 0.62 ? at.lerpVectors(start, burst, u / 0.62) : at.lerpVectors(burst, end, (u - 0.62) / 0.38));
    return {
      bloom: [0.5, 0.5, 0.88],
      watch(now, cam) {
        const t = now % 48;
        const u = Math.max(0, Math.min(1, (t - 9) / 9)), age = t - HIT;
        head.position.copy(path(u));
        head.visible = t > 9 && u < 1;
        const grown = smooth(u, 0, 0.62), whole = head.visible && u < 0.62;
        head.scale.setScalar(17 + 31 * grown);
        head.renderOrder = 4;
        head.material.opacity = 0.75 + 0.25 * Math.sin(now * 31) * Math.sin(now * 17);
        stone.visible = whole;
        stone.position.copy(head.position);
        stone.rotation.set(now * 2.1, now * 1.3, now * 0.7);
        stone.renderOrder = 6;
        tongue.forEach((flame) => {
          const { k, flicker, off } = flame.userData, q = u - k * 0.11;
          flame.visible = head.visible && q > 0;
          if (!flame.visible) return;
          flame.position.copy(path(q)).addScaledVector(off, 3 + k * 20);
          flame.renderOrder = 3;
          flame.scale.setScalar((24 + 20 * grown) * (1 - k * 0.75) * (0.85 + 0.3 * Math.sin(now * 23 + flicker)));
        });
        ring.visible = false;
        const boom = age > -0.4 ? Math.exp(-(((age - 0.3) / 1.1) ** 2)) : 0;
        flash.position.copy(burst);
        flash.scale.setScalar(1 + boom * 560);
        flash.visible = boom > 0.02;
        // for a moment everything is white; then the eye is dazzled and the morning looks dark, until it has found itself again
        const dazzled = ease(age, 0.9, 2.2) * (1 - ease(age, 3.5, 9));
        renderer.toneMappingExposure = (1 + boom ** 3 * 2.6) * (1 - dazzled * 0.62);
        fill.intensity = (0.9 + boom * 1.1) * (1 - 0.3 * dazzled);
        smoke.userData.set(u, t - 9);
        pieces.forEach((p) => {
          const own = u - 0.62 - p.lag;
          p.piece.visible = p.rock.visible = own > 0 && u < 1;
          if (!p.piece.visible) return;
          p.piece.position.copy(path(0.62 + own * p.along));
          p.piece.position.y += p.up * own * 3;
          p.piece.scale.setScalar(15 * (1 - own * 2.2));
          p.rock.position.copy(p.piece.position);
          p.rock.rotation.set(now * 3 + p.lag * 40, now * 2, 0);
          p.rock.scale.setScalar(Math.max(0.01, 1 - own * 2.4));
        });
        bolide.position.copy(head.position).sub(V(0, 0, -30)).normalize().multiplyScalar(110).add(bolide.target.position);
        bolide.intensity = (head.visible ? smooth(u, 0, 0.62) * 1.6 : 0) + boom * 3.2;
        vapour.forEach(({ puff, x, z, lag }) => {
          const k = (now * 0.16 + lag) % 1;
          puff.position.set(x + k * k * 1.6, height(x, z) + 0.15 + k * 3.4, z + Math.sin(lag * 9) * 0.2);
          puff.scale.setScalar(0.4 + k * 2.2);
          puff.material.opacity = 0.5 * Math.sin(Math.PI * k);
        });
        const bang = t - 34;
        storm.all.forEach((o) => {
          // the front runs up the street, over us and on
          const own = bang - (100 + o.z0) / 260, [a, b, c] = o.own;
          o.alpha = own > 0 ? ease(own, 0, 0.12) * Math.exp(-own * 0.85) * 0.7 : 0;
          if (!o.alpha) return;
          const side = o.seed < 0.45 ? (a < 0.5 ? -1 : 1) : 0;
          o.x = side ? side * (8.4 - own * 1.6) : (a - 0.5) * 13;
          o.y = (side ? 2 + b * 11 : 0.3 + b * 2.6) + own * (0.9 - (side ? 1.2 : 0)) * (1 + c);
          o.z = o.z0 + Math.min(own, 1.2) * 19 + own * 2;
          o.alpha *= 0.3 + 0.7 * ease(Math.abs(o.z - 4), 1, 9); // (thinner right at the eye: it goes through us, it does not stick there)
          o.size = 1.2 + c * 1.6 + Math.sqrt(own) * 3.4; o.y = Math.max(o.y, o.size * 0.82); // (a cloud rests on the street, the street does not cut it off)
          o.turn = a * 6 + own * (b - 0.5);
        });
        storm.done(cam);
        alarms.forEach((lamp) => (lamp.visible = bang > 0.6 && (now * 1.25 + lamp.userData.lag) % 1 < 0.5));
        glass(bang, height);
        boomSound(bang);
        cracks.visible = bang > 0;
        // the blast breaks the panes, shakes the snow off the roofs and bends the birches
        holes.visible = bang > 0.12;
        flakes.forEach((f, i) => {
          if (bang < 0 || bang > 5) return powder.set(i, 0, -900, 0);
          const y = f.w.foot + f.w.tall - f.b * 2.6 * bang * bang * 0.6 + f.c * bang;
          powder.set(i, f.w.x - f.w.side * f.c * 3 * Math.min(bang, 2), Math.max(0.1, y), f.w.z + f.a * 12 + f.a * bang * 2);
        });
        powder.done();
        powder.points.material.opacity = 0.5 * (1 - smooth(bang, 2.5, 5));
        const sway = bang > 0 ? Math.exp(-bang * 0.8) * Math.sin(bang * 9) * 0.12 : 0;
        trees.forEach((tree) => (tree.rotation.z = sway));
        // people stop and look up at the trail
        folk.forEach((g, i) => {
          const late = i * 0.17; // (not all in the same instant)
          const which = bang > 0.2 + late * 0.25 && bang < 5 + late * 2 ? 2 : t > 10 + late && bang < 0.2 + late * 0.25 ? 1 : 0;
          g.userData.postures.forEach((body, k) => (body.visible = k === which));
        });
        // their breath stands white in the frost
        breath.forEach(({ puff, who, lag }) => {
          const k = (now * 0.36 + lag) % 1, duck = who.userData.postures[2].visible, size = who.userData.postures[0].scale.x;
          const way = V(-Math.sin(who.rotation.y), 0, -Math.cos(who.rotation.y)), far = 0.13 + k * 0.38 + (duck ? 0.2 : 0);
          puff.position.copy(who.position).addScaledVector(way, far * size);
          puff.position.y += ((duck ? 1.27 : 1.57) + k * 0.12) * size;
          puff.scale.setScalar(0.07 + k * 0.3);
          puff.material.opacity = k < 0.6 ? 0.55 * Math.sin((Math.PI * k) / 0.6) : 0;
        });
        steam(now);
        // the moment the front is here: a blow, and for a breath the street is lost in the flying snow
        const hit = Math.exp(-(((bang - 0.45) / 0.3) ** 2));
        scene.fog.density = 0.0046 + (bang > 0 ? hit * 0.055 : 0);
        const shake = bang > 0 ? Math.exp(-bang * 1.1) * 0.5 + hit * 0.45 : 0;
        // the eye goes nearer as the stone burns, and springs back at the bang
        const near = ease(t, 9, 12.5) * (1 - ease(t, 16, 21)), wide = cam.aspect < 1 ? 76 : 62, fov = wide - near * 26 + (bang > 0 ? Math.exp(-bang * 1.6) * 9 : 0);
        if (Math.abs(cam.fov - fov) > 0.01) (cam.fov = fov), cam.updateProjectionMatrix();
        cam.position.set(Math.sin(now * 37) * shake, height(0, 4) + 1.7 + Math.sin(now * 29) * shake, 4 + (bang > 0 ? hit * 0.9 : 0)); // (pushed back a step)
        const look = smooth(t, 9, 14) * (1 - smooth(t, 30, 33.5));
        cam.rotation.set(0.13 + look * 0.16, Math.sin(now * 0.07) * 0.03 + (t > 9 && t < 31 ? Math.max(-0.2, Math.min(0.2, -head.position.x / 900)) * look : 0), 0);
      },
    };
  },
};
