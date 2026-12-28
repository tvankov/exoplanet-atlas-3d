// A street in Chelyabinsk in February: panel blocks with balconies, parked cars under snow, bare birches, people in winter coats,
// snow heaps along the kerb and the striped chimneys of the works at the far end. Everything stands on the ground it is given.
import * as THREE from "three";
import { V, rand, noise, crease } from "./kit.js";

const std = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// one wall, drawn for its own size, so that nothing is repeated: panel seams, windows, soot below the sills
function wall(colour, cols, floors, seed) {
  const c = document.createElement("canvas"), cw = 72, fh = 80;
  c.width = cols * cw * 2, c.height = floors * fh * 2;
  const g = c.getContext("2d"), random = rand(seed), width = cols * cw, height = floors * fh;
  g.scale(2, 2);
  g.fillStyle = colour;
  g.fillRect(0, 0, width, height);
  // fine grain of the plaster, frost low down, rain streaks from the roof
  for (let i = 0; i < cols * floors * 420; i++) {
    g.fillStyle = `rgba(${random() < 0.5 ? "0,0,0" : "255,255,255"},${random() * 0.12})`;
    g.fillRect(random() * width, random() * height, 0.5 + random(), 0.5 + random());
  }
  for (let i = 0; i < cols * 7; i++) {
    const x = random() * width, long = 20 + random() * height * 0.4, streak = g.createLinearGradient(0, 0, 0, long);
    streak.addColorStop(0, "rgba(50,40,36,0.2)");
    streak.addColorStop(1, "rgba(50,40,36,0)");
    g.fillStyle = streak;
    g.fillRect(x, 0, 1 + random() * 2.5, long);
  }
  for (let i = 0; i < cols * floors * 60; i++) {
    g.fillStyle = `rgba(${random() < 0.5 ? "0,0,0" : "255,255,255"},${random() * 0.07})`;
    g.fillRect(random() * width, random() * height, 2 + random() * 9, 2 + random() * 6);
  }
  for (let y = 0; y < floors; y++)
    for (let x = 0; x < cols; x++) {
      const px = x * cw + 15, py = y * fh + 18, lit = random() < 0.14;
      g.fillStyle = `rgba(${random() < 0.5 ? "30,20,20" : "255,250,240"},${random() * 0.16})`;
      g.fillRect(x * cw, y * fh, cw, fh);
      g.strokeStyle = "rgba(34,26,26,0.62)";
      g.lineWidth = 2.4;
      g.strokeRect(x * cw, y * fh, cw, fh);
      g.strokeStyle = "rgba(255,246,232,0.35)";
      g.lineWidth = 1;
      g.strokeRect(x * cw + 2, y * fh + 2, cw - 4, fh - 4);
      // here and there a patched panel, or an air conditioner under the window
      if (random() < 0.09) {
        g.fillStyle = "rgba(235,228,214,0.45)";
        g.fillRect(x * cw + 3, y * fh + 3, cw - 6, 14 + random() * 40);
      }
      g.fillStyle = "#e4e2e0";
      g.fillRect(px - 4, py - 4, 50, 52);
      const glass = g.createLinearGradient(px, py, px + 42, py + 44);
      glass.addColorStop(0, lit ? "#ffe2a0" : "#6c86ac");
      glass.addColorStop(1, lit ? "#d89040" : "#1c2438");
      g.fillStyle = glass;
      g.fillRect(px, py, 42, 44);
      if (random() < 0.5) {
        g.fillStyle = ["#c8b090", "#a05850", "#d8d4c8", "#708870"][Math.floor(random() * 4)] + "b0";
        g.fillRect(px + (random() < 0.5 ? 0 : 28), py, 14, 44);
      }
      g.fillStyle = "rgba(255,226,205,0.16)";
      g.beginPath(), g.moveTo(px + random() * 20, py), g.lineTo(px + 26 + random() * 16, py), g.lineTo(px + 8, py + 44), g.lineTo(px, py + 44), g.fill();
      g.fillStyle = "rgba(8,10,20,0.55)";
      g.fillRect(px, py, 42, 4);
      g.fillRect(px, py, 3, 44);
      g.fillStyle = "#e4e2e0";
      g.fillRect(px + 20, py, 3, 44);
      g.fillRect(px, py + 14, 42, 3);
      if (cols > 1 && random() < 0.12) {
        g.fillStyle = "#b8b8bc";
        g.fillRect(px + 8, py + 56, 22, 12);
        g.fillStyle = "#4a4c54";
        g.beginPath(), g.arc(px + 19, py + 62, 4.5, 0, 6.3), g.fill();
      }
      g.fillStyle = "#f4f6fc";
      g.fillRect(px - 6, py + 48, 54, 5);
      const soot = g.createLinearGradient(0, py + 53, 0, py + 72);
      soot.addColorStop(0, "rgba(40,30,30,0.3)");
      soot.addColorStop(1, "rgba(40,30,30,0)");
      g.fillStyle = soot;
      g.fillRect(px - 2, py + 53, 46, 19);
    }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.86 });
}

function add(group, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
const box = (group, w, h, d, material, x, y, z) => add(group, new THREE.BoxGeometry(w, h, d), material, x, y, z);

// blocks of flats on both sides; gives back where the windows of the near ones are
export function blocks(scene, height, random) {
  const colours = ["#c4a894", "#aaa6ac", "#c8b488", "#9cacb0", "#b89088"], cache = new Map();
  const skin = (colour, cols, floors, v) => {
    const key = `${colour} ${cols} ${floors} ${v}`;
    if (!cache.has(key)) cache.set(key, wall(colour, cols, floors, 400 + cache.size * 7));
    return cache.get(key);
  };
  const snow = std(0xeef2fa, 0.95), trim = std(0x6c6660, 0.9), rail = std(0x8890a0, 0.6, 0.4), dark = std(0x30261e, 0.8), metal = std(0x404450, 0.5, 0.7);
  const near = [], trimmings = { stone: [], snow: [], ice: [] }, seat = new THREE.Object3D();
  const put = (list, x, y, z, sx, sy, sz) => {
    seat.position.set(x, y, z);
    seat.scale.set(sx, sy, sz);
    seat.updateMatrix();
    list.push(seat.matrix.clone());
  };
  for (let i = 0; i < 10; i++)
    for (const side of [-1, 1]) {
      const floors = [5, 5, 7, 9][Math.floor(random() * 4)], tall = floors * 2.2 + 0.8, z = -12 - i * 15, x = side * (15.5 + random() * 4);
      const colour = colours[Math.floor(random() * colours.length)], foot = height(x, z) - 0.4, variant = i % 2;
      const long = skin(colour, 6, floors, variant), end = skin(colour, 4, floors, variant);
      const g = new THREE.Group();
      g.position.set(x, foot, z);
      add(g, new THREE.BoxGeometry(9, tall, 12.6), [long, long, snow, trim, end, end], 0, tall / 2, 0);
      box(g, 9.5, 0.35, 13.1, snow, 0, tall + 0.17, 0);
      box(g, 9.2, 1.1, 12.8, trim, 0, 0.55, 0);
      // the roof: stair houses, chimneys, aerials
      for (const dz of [-3.5, 3.5]) {
        box(g, 2, 1.2, 2.2, trim, side * 1.5, tall + 0.9, dz);
        box(g, 2.2, 0.2, 2.4, snow, side * 1.5, tall + 1.6, dz);
      }
      for (let k = 0; k < 4; k++) {
        const ax = -side * (1 + random() * 3), az = (random() - 0.5) * 11, h = 1 + random() * 1.4;
        box(g, 0.05, h, 0.05, metal, ax, tall + h / 2, az);
        box(g, 0.05, 0.04, 0.7, metal, ax, tall + h, az);
      }
      // the street side: doors with little roofs, and balconies, some closed in
      const face = -side * 4.5;
      for (const dz of [-3.2, 3.2]) {
        box(g, 0.12, 2.1, 1.3, dark, face - side * 0.02, 1.45, dz);
        box(g, 1.3, 0.14, 2, trim, face - side * 0.6, 2.75, dz);
        box(g, 1.34, 0.1, 2.04, snow, face - side * 0.6, 2.87, dz);
      }
      for (let f = 1; f < floors; f++)
        for (const col of [1, 4]) {
          const bz = 6.3 - (col + 0.5) * 2.1, by = tall - 0.4 - (floors - f) * (tall / floors), closed = random() < 0.35;
          box(g, 0.75, 0.1, 1.9, trim, face - side * 0.38, by + 0.3, bz);
          box(g, 0.07, closed ? 1.7 : 0.75, 1.9, closed ? rail : skin(colour, 1, 1, 9), face - side * 0.74, by + (closed ? 1.2 : 0.72), bz);
          box(g, 0.82, 0.09, 1.96, snow, face - side * 0.38, by + (closed ? 2.1 : 0.4), bz);
        }
      const front = x - side * 4.5, out = -side;
      for (let f = 0; f < floors; f++)
        for (let col = 0; col < 6; col++) {
          if (f < floors - 1 && (col === 1 || col === 4)) continue; // balconies hang there
          const wz = z - 6.3 + (col + 0.5) * 2.1, high = foot + tall - ((f * 80 + 18) / (floors * 80)) * tall, low = foot + tall - ((f * 80 + 62) / (floors * 80)) * tall;
          if (low < foot + 1.2) continue;
          put(trimmings.stone, front + out * 0.09, low - 0.05, wz, 0.18, 0.09, 1.46);
          put(trimmings.snow, front + out * 0.11, low + 0.03, wz, 0.17, 0.08 + random() * 0.05, 1.36);
          put(trimmings.stone, front + out * 0.07, high + 0.06, wz, 0.14, 0.1, 1.46);
          for (const edge of [-0.66, 0.66]) put(trimmings.stone, front + out * 0.05, (high + low) / 2, wz + edge, 0.1, high - low, 0.09);
        }
      for (let k = 0; k < 46; k++) {
        const long = 0.08 + random() ** 3 * 0.55;
        put(trimmings.ice, x - side * 4.72, foot + tall - long / 2, z - 6.4 + random() * 12.8, 0.035, long, 0.035);
      }
      scene.add(g);
      if (i < 4) near.push({ x: x - side * 4.6, z, tall, foot, floors, side });
    }
  const cube = new THREE.BoxGeometry(1, 1, 1), spike = new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI);
  for (const [list, shape, material] of [[trimmings.stone, cube, std(0xc9c4bc, 0.85)], [trimmings.snow, cube, snow], [trimmings.ice, spike, std(0xd8ecff, 0.12, 0.25)]]) {
    const mesh = new THREE.InstancedMesh(shape, material, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  return near;
}

// the dark, empty frames that the blast leaves
export function broken(scene, near, random) {
  const list = [];
  for (const w of near)
    for (let f = 0; f < w.floors; f++)
      for (const col of [0, 2, 3, 5]) if (random() < 0.6) list.push([w.x + w.side * 0.06, w.foot + w.tall - (f + 0.5) * (w.tall / w.floors), w.z + 6.3 - (col + 0.5) * 2.1, w.side, w.tall / w.floors]);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x07080c }), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, side, high], i) => {
    o.position.set(x, y, z);
    o.rotation.y = -side * Math.PI / 2;
    o.scale.set(1.05, high * 0.5, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

export function cars(scene, height, random, phone) {
  const soft = (path, wide, round, swell = round) => new THREE.ExtrudeGeometry(path, { depth: wide - round * 2, bevelSize: swell, bevelThickness: round, bevelSegments: 6, curveSegments: 24 }).translate(0, 0, -(wide - round * 2) / 2);
  // a low, wedge-shaped body with the arches over the wheels cut out
  const side_ = new THREE.Shape();
  side_.moveTo(-2.05, 0.34);
  side_.lineTo(-1.87, 0.34);
  side_.absarc(-1.38, 0.38, 0.49, Math.PI, 0, true);
  side_.lineTo(0.89, 0.34);
  side_.absarc(1.38, 0.38, 0.49, Math.PI, 0, true);
  side_.lineTo(2.1, 0.34);
  side_.quadraticCurveTo(2.24, 0.42, 2.18, 0.64);
  side_.quadraticCurveTo(2.0, 0.82, 1.2, 0.93);
  side_.quadraticCurveTo(0.2, 1.03, -1.6, 1.08);
  side_.quadraticCurveTo(-2.1, 1.09, -2.14, 0.9);
  side_.quadraticCurveTo(-2.18, 0.5, -2.05, 0.34);
  const shape = (points) => {
    const p = new THREE.Shape();
    p.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 2) p.quadraticCurveTo(...points[i], ...points[i + 1]);
    return p;
  };
  const body = soft(side_, 1.82, 0.19, 0.07); // (swelling the outline more would swallow lamps and wheels)
  const cabin = soft(shape([[-1.78, 1.0], [-1.2, 1.4], [-0.6, 1.47], [0.05, 1.52], [0.42, 1.36], [0.8, 1.14], [1.22, 0.9]]), 1.56, 0.17);
  const top = soft(shape([[-1.05, 1.43], [-0.5, 1.58], [0.22, 1.43], [-0.4, 1.47], [-1.05, 1.43]]), 1.34, 0.09);
  const pillar = new THREE.BoxGeometry(0.07, 0.44, 1.585);
  // the greenhouse of a car draws in towards the roof
  const narrow = (y) => 1 - Math.max(0, y - 1) * 0.3;
  for (const [geometry, lift] of [[cabin, 0], [top, 0], [pillar, 1.22]]) {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * narrow(p.getY(i) + lift));
  }
  // the frame round the side windows, the arches over the wheels and the gaps of the doors: they make a car of the shape
  const frames = [-1, 1].map((side) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.76, 1.04], [-1.2, 1.4], [-0.6, 1.48], [0.05, 1.53], [0.43, 1.37], [0.82, 1.14], [1.2, 0.93]].map(([x, y]) => new THREE.Vector3(x, y, side * 0.79 * narrow(y))), false, "catmullrom", 0.2), 48, 0.04, 8));
  const belts = [-1, 1].map((side) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-1.76, 1.04, side * 0.8), new THREE.Vector3(1.2, 0.93, side * 0.8)), 4, 0.028, 8));
  const arch = new THREE.TorusGeometry(0.49, 0.045, 8, 28, Math.PI);
  const tyre = new THREE.TorusGeometry(0.29, 0.115, 12, phone ? 24 : 36), rim = new THREE.CylinderGeometry(0.245, 0.245, 0.17, 28).rotateX(Math.PI / 2), cap = new THREE.SphereGeometry(0.065, 12, 10);
  const spoke = new THREE.BoxGeometry(0.21, 0.048, 0.03).translate(0.125, 0, 0), lip = new THREE.TorusGeometry(0.225, 0.02, 8, 36);
  const mirrors = new THREE.SphereGeometry(0.1, 16, 12).scale(1, 0.7, 1.3);
  const glass = std(0x0a1220, 0.04, 0.9), rubber = std(0x0c0c10, 0.85), silver = std(0xdde2ea, 0.18, 1), dark = std(0x1a1c22, 0.4, 0.8), snow = std(0xeef2fa, 0.95), trim = std(0x14161a, 0.45, 0.3);
  const lamp = std(0xffffff, 0.15), tail = std(0xd01408, 0.2);
  lamp.emissive.set(0xdce8ff), tail.emissive.set(0x901004);
  lamp.emissiveIntensity = 1.6;
  const paints = [0x7c0d14, 0x122c5e, 0xc4cad2, 0x101318, 0x8a8f96, 0x0e4a48].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.26, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 }));
  // two stand in front, far enough to be seen whole on a narrow phone: [side, how far out, how far off, paint]
  const places = [[-1, 3.15, -11, 0], [1, 3.4, -14, 1]];
  for (let i = 0; i < 9; i++)
    for (const side of [-1, 1]) if (!(random() < 0.3 && i > 0)) places.push([side, 5.6, -5 - i * 10 - random() * 4 - (i === 0 ? 8 : 0)]);
  for (const [side, out_, z, own] of places) {
      const x = side * out_, g = new THREE.Group();
      g.position.set(x, height(x, z) - 0.04, z);
      g.userData.car = true;
      // parked along the kerb, the two in front at a slight angle so that one sees their flank and their lamps
      g.rotation.y = -Math.PI / 2 + (own !== undefined ? side * 0.42 : (random() < 0.3 ? Math.PI : 0) + (random() - 0.5) * 0.1);
      const paint = paints[own ?? Math.floor(random() * paints.length)];
      add(g, body, paint, 0, 0, 0);
      add(g, cabin, glass, 0, 0, 0);
      add(g, top, paint, 0, 0, 0);
      add(g, top, snow, -0.08, 0.035, 0).scale.set(0.93, 1, 0.86);
      add(g, pillar, trim, -0.35, 1.22, 0);
      for (const frame of frames) add(g, frame, paint, 0, 0, 0);
      for (const belt of belts) add(g, belt, silver, 0, 0, 0);
      for (const wz of [-0.915, 0.915]) {
        for (const wx of [-1.38, 1.38]) add(g, arch, trim, wx, 0.4, wz);
        for (const wx of [-0.82, -0.02, 0.8]) box(g, 0.018, 0.54, 0.008, trim, wx, 0.72, wz);
        for (const wx of [-0.62, 0.18]) box(g, 0.16, 0.035, 0.03, silver, wx, 0.89, wz);
      }
      for (const wx of [-1.38, 1.38])
        for (const out of [-1, 1]) {
          add(g, tyre, rubber, wx, 0.4, out * 0.87);
          add(g, rim, dark, wx, 0.4, out * 0.87);
          add(g, lip, silver, wx, 0.4, out * 0.965);
          for (let k = 0; k < 5; k++)
            for (const twin of [-0.11, 0.11]) add(g, spoke, silver, wx, 0.4, out * 0.965).rotation.z = (k / 5) * 6.2832 + twin;
          add(g, cap, silver, wx, 0.4, out * 0.98);
        }
      for (const wz of [-0.9, 0.9]) add(g, mirrors, paint, 0.72, 1.12, wz);
      // sills, the grille, the plates, slim lamps in front and one red band across the back
      for (const wz of [-0.9, 0.9]) box(g, 1.75, 0.09, 0.06, trim, 0, 0.4, wz);
      box(g, 0.08, 0.19, 0.9, trim, 2.22, 0.53, 0);
      for (const wz of [-0.6, 0.6]) box(g, 0.14, 0.085, 0.46, lamp, 2.22, 0.73, wz);
      box(g, 0.1, 0.08, 1.5, tail, -2.2, 0.9, 0);
      for (const wx of [-2.24, 2.28]) box(g, 0.02, 0.11, 0.46, silver, wx, wx < 0 ? 0.68 : 0.46, 0);
      for (const wz of [-0.55, 0.55]) add(g, cap, dark, -2.19, 0.46, wz);
      scene.add(g);
    }
  road(scene, height);
}

// the road: trodden snow with two dark pairs of ruts
function road(scene, height) {
  const c = document.createElement("canvas");
  c.width = 512, c.height = 2048;
  const g = c.getContext("2d"), random = rand(339);
  for (const x of [112, 196, 316, 400])
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${48 + random() * 30}, ${48 + random() * 30}, ${60 + random() * 30}, ${0.05 + random() * 0.14})`;
      g.beginPath(), g.ellipse(x + (random() - 0.5) * 38 + Math.sin(i * 0.011) * 6, random() * 2048, 3 + random() * 7, 8 + random() * 26, 0, 0, 6.3), g.fill();
    }
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(240,244,255,${random() * 0.35})`;
    g.beginPath(), g.arc(random() * 512, random() * 2048, random() * 3.4, 0, 6.3), g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plane = new THREE.PlaneGeometry(11, 170, 20, 340).rotateX(-Math.PI / 2).translate(0, 0, -70);
  const p = plane.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) + 0.025);
  plane.computeVertexNormals();
  const mesh = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.55 }));
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// bare birches; they give way when the blast comes
export function birches(scene, height, random, phone) {
  const at = [], col = [], c = new THREE.Color(), white = new THREE.Color(0xd8d4cc), bark = new THREE.Color(0x2c2420);
  const limb = (from, dir, long, thick, depth) => {
    const to = from.clone().addScaledVector(dir, long);
    const piece = new THREE.CylinderGeometry(thick * 0.6, thick, long, depth > 2 ? 7 : 4, depth > 2 ? 5 : 1).toNonIndexed();
    piece.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    piece.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    const p = piece.attributes.position;
    for (let i = 0; i < p.count; i++) {
      at.push(p.getX(i), p.getY(i), p.getZ(i));
      const mark = noise(p.getX(i) * 9, p.getY(i) * 7 + p.getZ(i) * 9) > 0.62;
      c.copy(depth > 2 && !mark ? white : bark).toArray(col, col.length);
    }
    if (depth === 0) return;
    for (let k = 0; k < 3; k++) {
      const next = dir.clone().add(V((random() - 0.5) * 1.5, random() * 0.5, (random() - 0.5) * 1.5)).normalize();
      limb(from.clone().addScaledVector(dir, long * (0.55 + k * 0.22)), next, long * 0.62, thick * 0.45, depth - 1);
    }
  };
  limb(V(0, 0, 0), V(0, 1, 0), 3.6, 0.17, 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const trees = [];
  for (let i = 0; i < (phone ? 8 : 10); i++)
    for (const side of [-1, 1]) {
      const x = side * (8.8 + random() * 0.8), z = -11 - i * 13 - random() * 4;
      const tree = add(scene, geometry, material, x, height(x, z) - 0.1, z);
      tree.rotation.y = random() * 6.3;
      tree.scale.setScalar(0.8 + random() * 0.4);
      tree.receiveShadow = false;
      trees.push(tree);
    }
  return trees;
}

// ploughed snow along the kerb, sunk into the road
export function heaps(scene, height, random, phone) {
  const lump = new THREE.IcosahedronGeometry(1, 6), p = lump.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.82 + noise(v.x * 2.3 + v.y * 1.7, v.z * 2.3) * 0.36);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  crease(lump);
  for (const side of [-1, 1]) {
    const bank = new THREE.PlaneGeometry(1, 1, 24, phone ? 500 : 900), at = bank.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) + 0.5, z = 8 - (at.getY(i) + 0.5) * 150, x = side * (6.5 + u * 2.3);
      const swell = Math.sin(u * Math.PI) ** 0.8 * (0.3 + noise(z / 2.6, side * 5) * 0.55 + noise(z / 0.7, u * 4) * 0.14);
      at.setXYZ(i, x, height(x, z) - 0.03 + swell * (1 + (noise(u * 9 + side, z / 0.35) - 0.5) * 0.3), z);
    }
    bank.computeVertexNormals();
    const snowBank = new THREE.Mesh(bank, new THREE.MeshStandardMaterial({ color: 0xeef1f8, roughness: 0.82, side: THREE.DoubleSide }));
    snowBank.receiveShadow = snowBank.castShadow = true;
    scene.add(snowBank);
  }
  const count = phone ? 130 : 220, mesh = new THREE.InstancedMesh(lump, std(0xdfe4f0, 0.95), count), o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, x = side * (7.1 + random() * 0.9), z = 2 - random() * 130, size = 0.3 + random() * 0.55;
    o.position.set(x, height(x, z) - size * 0.12, z);
    o.scale.set(size, size * 0.55, size * (1 + random()));
    o.rotation.y = random() * 6.3;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}

export function people(scene, height, random) {
  const coats = [0x7c2c28, 0x28385c, 0x3c3c34, 0x6c4c28, 0x1c1c22].map((c) => std(c, 0.92));
  const face = std(0xc89878, 0.8), fur = std(0x3a2c22, 1), boot = std(0x161418, 0.85);
  const coat = new THREE.LatheGeometry([[0.02, 0.62], [0.3, 0.64], [0.23, 1.05], [0.27, 1.4], [0.2, 1.52], [0.07, 1.57]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const leg = new THREE.CapsuleGeometry(0.09, 0.55, 3, 8), arm = new THREE.CapsuleGeometry(0.065, 0.55, 3, 8), head = new THREE.SphereGeometry(0.14, 14, 12);
  const hat = new THREE.SphereGeometry(0.165, 14, 8, 0, 6.2832, 0, 1.75);
  const foot = new THREE.SphereGeometry(0.11, 12, 8), shoulder = new THREE.SphereGeometry(0.11, 12, 10), hand = new THREE.SphereGeometry(0.07, 10, 8), scarf = new THREE.TorusGeometry(0.1, 0.055, 8, 18);
  const scarves = [0xb83830, 0xd8b048, 0x3c7890, 0xd8d4cc].map((c) => std(c, 0.95));
  return [[-1.2, -16.5], [-0.5, -16.9], [1.4, -19], [-7.9, -19], [2.4, -27], [8, -33]].map(([x, z]) => {
    const g = new THREE.Group(), cloth = coats[Math.floor(random() * coats.length)];
    for (const sx of [-0.12, 0.12]) add(g, leg, boot, sx, 0.37, 0);
    for (const sx of [-0.12, 0.12]) add(g, foot, boot, sx, 0.07, 0.05).scale.set(1, 0.7, 1.7);
    for (const sx of [-0.22, 0.22]) add(g, shoulder, cloth, sx, 1.4, 0).scale.set(1.15, 0.8, 1);
    for (const sx of [-0.37, 0.37]) add(g, hand, boot, sx, 0.72, 0);
    add(g, scarf, scarves[Math.floor(random() * scarves.length)], 0, 1.54, 0).rotation.x = Math.PI / 2;
    add(g, coat, cloth, 0, 0, 0);
    for (const sx of [-0.31, 0.31]) add(g, arm, cloth, sx, 1.1, 0).rotation.z = sx * 0.35;
    add(g, head, face, 0, 1.69, 0);
    add(g, hat, fur, 0, 1.74, 0);
    g.position.set(x, height(x, z) - 0.02, z);
    g.rotation.y = Math.PI + (random() - 0.5) * 1.4;
    g.scale.setScalar(0.92 + random() * 0.14);
    scene.add(g);
    return g;
  });
}

// the far end of the street: the works with their striped chimneys, and more blocks in the haze
export function skyline(scene, height, random) {
  const red = std(0x9c3c30, 0.9), pale = std(0xd4d0cc, 0.9);
  for (const [x, z, tall] of [[-26, -190, 46], [-12, -215, 56], [24, -200, 50]]) {
    const foot = height(x, z) - 0.5;
    for (let k = 0; k < 8; k++) add(scene, new THREE.CylinderGeometry(1.6 - (k + 1) * 0.08, 1.6 - k * 0.08, tall / 8, 14), k > 3 && k % 2 ? red : pale, x, foot + (k + 0.5) * tall / 8, z);
  }
  const far = ["#a89c98", "#969cac", "#b0a488", "#9c9498"].map((colour, i) => wall(colour, 8, 6, 700 + i * 11));
  for (let i = 0; i < 22; i++) {
    const x = (random() - 0.5) * 160, z = -170 - random() * 60, tall = 7 + random() * 16;
    const wide = 6 + random() * 9;
    box(scene, wide, tall, 6, far[i % far.length], x, height(x, z) + tall / 2 - 0.5, z);
  }
  const steam = [];
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), soft = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  soft.addColorStop(0, "rgba(255,240,235,0.85)");
  soft.addColorStop(1, "rgba(255,240,235,0)");
  g.fillStyle = soft;
  g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const [x, z, tall] of [[-26, -190, 46], [-12, -215, 56], [24, -200, 50]])
    for (let k = 0; k < 7; k++) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      scene.add(puff);
      steam.push({ puff, x, z, y: height(x, z) + tall, k });
    }
  return (now) => steam.forEach(({ puff, x, z, y, k }) => {
    const u = (now * 0.05 + k / 7) % 1;
    puff.position.set(x + u * u * 26, y + u * 9, z);
    puff.scale.setScalar(3 + u * 13);
    puff.material.opacity = 0.85 * (1 - u);
  });
}
