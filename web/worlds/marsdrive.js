// The floor of Jezero to be driven over: Perseverance in detail, the layered front of the old delta, boulders that stand
// in the way, pebbles under the wheels, and the tracks and dust the rover leaves behind.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { V, rand, noise, smooth } from "./kit.js";
import { billows, ease } from "./film.js";

// ---- the rover herself: NASA's own model of Perseverance (NASA/JPL-Caltech), as large as the real one.
// Forward here is -z and the model looks to +z, so it is turned round. All six wheels come as one piece: they are
// cut apart so that each can turn, and each can hang low while she comes down on the ropes.
export function perseverance(scene) {
  const g = new THREE.Group(), wheels = [];
  for (const side of [-1, 1]) for (const z of [-1, 0, 1]) {
    const wheel = new THREE.Group();
    wheel.userData = { side, row: z };
    wheel.position.y = 0.3, g.add(wheel), wheels.push(wheel);
  }
  scene.add(g);
  if (typeof window !== "undefined" && typeof document !== "undefined")
    new GLTFLoader().load(new URL("../models/perseverance.glb", import.meta.url).href, ({ scene: model }) => {
      model.rotation.y = Math.PI;
      model.updateMatrixWorld(true);
      model.traverse((o) => { if (o.isMesh) (o.castShadow = o.receiveShadow = true), [o.material].flat().forEach((m) => (m.envMapIntensity = 0.6, m.map && (m.map.anisotropy = 8), !m.userData.dimmed && !m.metalness && (m.userData.dimmed = true, m.color.multiplyScalar(0.72)))); });
      const rolling = [];
      model.traverse((o) => { if (o.isMesh && /wheels/i.test(`${o.name} ${o.parent?.name}`)) rolling.push(o); });
      if (rolling.length) cutWheels(rolling, wheels);
      for (const mesh of rolling) mesh.removeFromParent();
      g.add(model);
    }, undefined, (error) => console.error("Perseverance", error));
  return { g, wheels };
}

// every triangle goes to the wheel it lies in: by its side and by which of the three axles is nearest
function cutWheels(meshes, wheels) {
  const all = meshes.map((mesh) => {
    const shape = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    shape.applyMatrix4(mesh.matrixWorld);
    return { shape, material: mesh.material };
  });
  const box = new THREE.Box3();
  for (const { shape } of all) shape.computeBoundingBox(), box.union(shape.boundingBox);
  const rows = [box.min.z, (box.min.z + box.max.z) / 2, box.max.z], radius = (box.max.y - box.min.y) / 2;
  rows[0] += radius, rows[2] -= radius;
  const parts = wheels.map(() => []);
  for (const { shape, material } of all) {
    const at = shape.attributes.position, lists = wheels.map(() => []);
    for (let i = 0; i < at.count; i += 3) {
      const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3;
      let row = 0;
      for (let k = 1; k < 3; k++) if (Math.abs(z - rows[k]) < Math.abs(z - rows[row])) row = k;
      lists[(x > 0 ? 3 : 0) + row].push(i, i + 1, i + 2);
    }
    lists.forEach((list, n) => {
      if (!list.length) return;
      const own = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(shape.attributes)) {
        const size = attribute.itemSize, values = new Float32Array(list.length * size);
        list.forEach((i, k) => { for (let c = 0; c < size; c++) values[k * size + c] = attribute.getComponent(i, c); });
        own.setAttribute(name, new THREE.BufferAttribute(values, size));
      }
      parts[n].push({ shape: own, material });
    });
  }
  wheels.forEach((wheel, n) => {
    const around = new THREE.Box3();
    for (const { shape } of parts[n]) shape.computeBoundingBox(), around.union(shape.boundingBox);
    if (around.isEmpty()) return;
    const middle = around.getCenter(new THREE.Vector3());
    wheel.position.set(middle.x, middle.y, middle.z), (wheel.userData.rest = middle.y);
    for (const { shape, material } of parts[n]) {
      const mesh = new THREE.Mesh(shape.translate(-middle.x, -middle.y, -middle.z), material);
      mesh.castShadow = mesh.receiveShadow = true, wheel.add(mesh);
    }
  });
}

// ---- the front of the delta: beds of old mud and sand, hard ledges standing out over washed-back soft ones
export const DELTA = { x: -38, z: -56, turn: 0.6, wide: 78 };
export function deltaFront(height, maps, phone) {
  const along = phone ? 220 : 340, up = phone ? 56 : 80, at = [], uv = [], colour = [], index = [], cos = Math.cos(DELTA.turn), sin = Math.sin(DELTA.turn);
  for (let j = 0; j <= up; j++) for (let i = 0; i <= along; i++) {
    const s = (i / along - 0.5) * DELTA.wide, k = j / up, ends = smooth(0.5 - Math.abs(i / along - 0.5), 0, 0.16);
    const tall = (6.5 + (noise(s / 17, 3.1) - 0.5) * 6 + (noise(s / 5, 9.7) - 0.5) * 2) * ends;
    const y0 = k * tall, bed = noise(2.7, y0 * 1.9 + noise(s / 9, 1) * 0.8), fine = noise(8.3, y0 * 7.5);
    // the face leans back and is cut by gullies; the hard beds stand out as ledges
    const out = -k * 4.2 * (0.7 + 0.6 * noise(s / 11, 5)) + (bed > 0.52 ? 0.75 : 0) + (bed - 0.5) * 0.9 + (fine - 0.5) * 0.3 + (noise(s / 3.3, y0 / 2.2) - 0.5) * 1.5 + (noise(s / 0.9, y0 / 0.7) - 0.5) * 0.35 - smooth(noise(s / 6.5, 7), 0.62, 0.82) * 1.8;
    const back = k > 0.985 ? -5 : 0;
    const lx = s, lz = out + back, x = DELTA.x + lx * cos + lz * sin, z = DELTA.z - lx * sin + lz * cos;
    at.push(x, height(x, z) - 0.5 + y0 - (k > 0.985 ? 0.8 : 0), z);
    uv.push(s / 4, y0 / 4);
    const tone = bed > 0.52 ? 1.22 : 0.68 + bed * 0.55, grain = 0.85 + fine * 0.3;
    colour.push(tone * grain * 1.04, tone * grain * 0.94, tone * grain * (bed > 0.66 ? 0.9 : 0.8));
    if (i < along && j < up) { const n = j * (along + 1) + i; index.push(n, n + 1, n + along + 1, n + 1, n + along + 2, n + along + 1); }
  }
  let shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), shape.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)), shape.setIndex(index), shape.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, color: 0xb08c74, vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(shape, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// ---- boulders that stand in the way, each sunk a good third into the sand; and the carpet of pebbles under the wheels
export function rubble(height, maps, phone) {
  const group = new THREE.Group(), random = rand(318), solid = [], cos = Math.cos(DELTA.turn), sin = Math.sin(DELTA.turn);
  const material = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, color: 0x8e6a54, roughness: 0.9 });
  const lump = (detail, seed) => {
    const shape = new THREE.IcosahedronGeometry(1, detail), p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i)), s = 0.62 + noise(v.x * 1.3 + seed, v.y * 1.3 + v.z) * 0.55 + noise(v.x * 3.7, v.z * 3.7 + v.y * 2 + seed) * 0.28;
      // flat beds: broken off in slabs
      p.setXYZ(i, v.x * s, Math.round(v.y * s * 5) / 5 * 0.45 + v.y * s * 0.25, v.z * s);
    }
    return shape.computeVertexNormals(), shape;
  };
  const rock = (x, z, size) => {
    const mesh = new THREE.Mesh(lump(phone ? 3 : 4, random() * 40), material);
    mesh.scale.setScalar(size), mesh.rotation.y = random() * 6.28;
    mesh.position.set(x, height(x, z) + size * 0.16, z), mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    if (size > 0.35) solid.push([x, z, size * 0.95 + 1.35]);
  };
  // scattered over the floor, none where she lands
  for (let i = 0; i < 34; i++) { const a = random() * 6.2832, d = 11 + random() * 36; rock(Math.cos(a) * d, Math.sin(a) * d, 0.35 + random() ** 2 * 1.5); }
  // fallen from the delta, along its foot
  for (let i = 0; i < 60; i++) { const lx = (random() - 0.5) * DELTA.wide * 0.9, lz = 1 + random() ** 2 * 7; rock(DELTA.x + lx * cos + lz * sin, DELTA.z - lx * sin + lz * cos, 0.2 + random() ** 3 * 1.4); }
  const count = phone ? 2600 : 6500, pebble = new THREE.InstancedMesh(lump(1, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = random() * 6.2832, d = 1 + random() ** 1.4 * 46, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.01 + random() ** 4 * 0.075;
    m4.compose(V(x, height(x, z) + s * 0.06, z), q.setFromEuler(e.set(0, random() * 6.28, 0)), V(s, s * (0.6 + random() * 0.6), s * (0.7 + random() * 0.7)));
    pebble.setMatrixAt(i, m4);
    pebble.setColorAt(i, tint.setHSL(0.045 + random() * 0.025, 0.4 + random() * 0.2, 0.05 + random() * 0.09));
  }
  pebble.receiveShadow = true;
  group.add(pebble);
  // broken slabs of the old lake bed, in clusters like cracked paving, sunk in the sand
  const slabs = phone ? 260 : 620, slab = new THREE.InstancedMesh(lump(1, 23), new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, roughness: 0.95 }), slabs);
  let cx = 0, cz = 0;
  for (let i = 0; i < slabs; i++) {
    if (i % 14 === 0) { const a = random() * 6.2832, d = 6 + random() * 50; (cx = Math.cos(a) * d), (cz = Math.sin(a) * d); }
    const x = cx + (random() - 0.5) * 7, z = cz + (random() - 0.5) * 7, size = 0.09 + random() ** 3 * 0.45;
    m4.compose(V(x, height(x, z) - size * 0.05, z), q.setFromEuler(e.set((random() - 0.5) * 0.08, random() * 6.28, (random() - 0.5) * 0.08)), V(size, size * 0.2, size * (0.4 + random() * 0.5)));
    slab.setMatrixAt(i, m4);
    const v = 0.42 + random() * 0.26;
    slab.setColorAt(i, tint.setRGB(v, v * 0.86, v * 0.74));
  }
  slab.receiveShadow = true;
  group.add(slab);
  return { group, solid };
}

// ---- driving: forward and back, steering, the rover lies as the ground lies; boulders and the delta stop her
export function driving(scene, car, height, solid, sun, phone, start = 0.6) {
  let h = start, speed = 0, laid = 0, since = 0, clock = 0;
  const tread = new THREE.PlaneGeometry(0.38, 0.2).rotateX(-Math.PI / 2);
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const pen = c.getContext("2d");
  if (pen) for (let i = 0; i < 4; i++) (pen.fillStyle = i % 2 ? "rgba(52,24,12,0.75)" : "rgba(70,34,18,0.35)"), pen.fillRect(0, i * 16, 64, 16);
  const tracks = new THREE.InstancedMesh(tread, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 1400);
  tracks.count = 0, tracks.frustumCulled = false, tracks.receiveShadow = true;
  scene.add(tracks);
  const dust = billows(scene, phone ? 60 : 110, { sun, sunColour: 0xffd8b4, sky: 0xcaa482, below: 0x8a6448, fog: 0.004, fogColour: 0xcfa884, soft: 1.6 });
  const random = rand(44);
  dust.all.forEach((o) => Object.assign(o, { age: 9, alpha: 0, r: 0.66, g: 0.46, b: 0.32, size: 0.2, x: 0, y: -50, z: 0 }));
  let next = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  const forward = () => [-Math.sin(h), -Math.cos(h)];
  const lie = () => {
    const pos = car.g.position, [fx, fz] = forward();
    pos.y = height(pos.x, pos.z);
    const pitch = Math.atan2(height(pos.x + fx * 1.15, pos.z + fz * 1.15) - height(pos.x - fx * 1.15, pos.z - fz * 1.15), 2.3);
    const roll = Math.atan2(height(pos.x - fz * 1.17, pos.z + fx * 1.17) - height(pos.x + fz * 1.17, pos.z - fx * 1.17), 2.34);
    car.g.rotation.set(pitch, h, -roll, "YXZ");
  };
  return {
    get heading() { return h; },
    get speed() { return speed; },
    move(dt, ahead, side) {
      speed += (ahead * 2.6 - speed) * Math.min(1, dt * 2.5);
      const turn = -side * dt * 0.9 * (speed < -0.1 ? -1 : 1);
      h += turn;
      const pos = car.g.position, was = pos.clone(), [fx, fz] = forward();
      pos.x += fx * speed * dt, pos.z += fz * speed * dt;
      // boulders: she slides off them; the delta: she stops before it; and she does not stray too far
      for (const [x, z, r] of solid) { const d = Math.hypot(pos.x - x, pos.z - z); if (d < r && d > 1e-6) (pos.x = x + ((pos.x - x) / d) * r), (pos.z = z + ((pos.z - z) / d) * r); }
      const cos = Math.cos(DELTA.turn), sin = Math.sin(DELTA.turn), dx = pos.x - DELTA.x, dz = pos.z - DELTA.z, lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      if (Math.abs(lx) < DELTA.wide / 2 && lz < 6) (pos.x += (6 - lz) * sin), (pos.z += (6 - lz) * cos);
      const far = Math.hypot(pos.x, pos.z);
      if (far > 60) (pos.x *= 60 / far), (pos.z *= 60 / far);
      lie();
      const go = Math.hypot(pos.x - was.x, pos.z - was.z) * Math.sign(speed);
      car.wheels.forEach((w) => (w.rotation.x -= go / 0.28));
      // turning on the spot the wheels of the two sides run against each other
      if (Math.abs(go) < 0.001 && turn) car.wheels.forEach((w) => (w.rotation.x -= (turn * w.position.x) / 0.28));
      since += Math.abs(go);
      if (since > 0.19) {
        since = 0;
        for (const s of [-1.17, 1.17]) {
          const x = pos.x + Math.cos(h) * s - fx * 1.15 * Math.sign(speed), z = pos.z - Math.sin(h) * s - fz * 1.15 * Math.sign(speed);
          m4.compose(V(x, height(x, z) + 0.008, z), q.setFromAxisAngle(up, h), V(1, 1, 1));
          tracks.setMatrixAt(laid % 1400, m4), (laid += 1);
          const o = dust.all[next++ % dust.all.length];
          Object.assign(o, { age: 0, x, z, y: height(x, z) + 0.1, q: random() });
        }
        tracks.count = Math.min(1400, laid), (tracks.instanceMatrix.needsUpdate = true);
      }
    },
    puff(dt, cam) {
      clock += dt;
      for (const o of dust.all) {
        o.age += dt;
        const k = o.age / 1.8;
        o.alpha = k < 1 ? 0.3 * (1 - k) * ease(k, 0, 0.12) * Math.min(1, Math.abs(speed)) : 0;
        if (k < 1) (o.size = 0.18 + k * (0.7 + o.q * 0.5)), (o.y += dt * 0.25);
      }
      dust.done(cam);
    },
  };
}
