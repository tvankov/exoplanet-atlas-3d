// A street in Chelyabinsk in February: panel blocks with balconies, parked cars under snow, bare birches, people in winter coats,
// snow heaps along the kerb and the striped chimneys of the works at the far end. Everything stands on the ground it is given.
import * as THREE from "three";
import { V, rand, noise, crease } from "./kit.js";
import { person } from "./people.js";

const std = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// one wall of a panel block, drawn for its own size so that nothing is repeated: a colour picture, a relief (joints and window
// niches lie deep, sills stand out) and a gloss picture (glass mirrors the sky, concrete does not). Far off, the colour picture is
// enough and half as fine.
function wall(colour, cols, floors, seed, far = false) {
  const random = rand(seed), cw = 72, fh = 80, width = cols * cw, height = floors * fh;
  const sheet = (scale) => {
    const c = document.createElement("canvas");
    c.width = width * scale, c.height = height * scale;
    const g = c.getContext("2d", { willReadFrequently: scale === 1 });
    g.scale(scale, scale);
    return [c, g];
  };
  const [c, g] = sheet(far ? 1 : 1.75), [deep, h] = sheet(far ? 0.25 : 0.75), [gloss, r] = sheet(far ? 0.25 : 0.75);
  const both = (x, y, w, t, tone, surface) => {
    h.fillStyle = `rgb(${tone},${tone},${tone})`, h.fillRect(x, y, w, t);
    if (surface) r.fillStyle = surface, r.fillRect(x, y, w, t);
  };
  const fill = (style, x, y, w, t) => ((g.fillStyle = style), g.fillRect(x, y, w, t));
  const blot = (x, y, wide, tone, alpha) => {
    const soft = g.createRadialGradient(x, y, 0, x, y, wide);
    soft.addColorStop(0, `rgba(${tone},${alpha})`);
    soft.addColorStop(1, `rgba(${tone},0)`);
    fill(soft, x - wide, y - wide, wide * 2, wide * 2);
  };
  const rough = "rgb(0,225,0)", pane = "rgb(0,96,90)", icy = "rgb(0,200,20)";
  fill(colour, 0, 0, width, height);
  both(0, 0, width, height, 128, rough);
  // each slab left the works with its own shade
  for (let y = 0; y < floors; y++)
    for (let x = 0; x < cols; x++) {
      const odd = random();
      fill(odd < 0.12 ? "rgba(232,226,214,0.34)" : `rgba(${random() < 0.55 ? "48,38,34" : "255,248,236"},${random() * 0.17})`, x * cw, y * fh, cw, fh);
    }
  // pebbles set in the face of the concrete
  for (let i = 0; i < cols * floors * (far ? 60 : 420); i++) {
    const x = random() * width, y = random() * height, s = 0.4 + random() * 0.9, dark = random() < 0.55;
    fill(dark ? `rgba(40,32,30,${0.08 + random() * 0.22})` : `rgba(255,250,240,${0.06 + random() * 0.2})`, x, y, s, s);
    if (i % 4 === 0 && !far) both(x, y, s, s, dark ? 112 : 146);
  }
  // years of weather: wide soft patches, dirt washed down from the roof, rust from old fittings
  for (let i = 0; i < cols * floors * 2; i++) blot(random() * width, random() * height, 14 + random() * 46, random() < 0.6 ? "56,44,36" : "240,236,228", 0.05 + random() * 0.13);
  for (let i = 0; i < cols * 11; i++) {
    const x = random() * width, long = 16 + random() ** 2 * height * 0.55, y = random() < 0.6 ? 0 : random() * height, streak = g.createLinearGradient(0, y, 0, y + long);
    streak.addColorStop(0, `rgba(${random() < 0.12 ? "140,72,30" : "46,38,34"},${0.14 + random() * 0.2})`);
    streak.addColorStop(1, "rgba(46,38,34,0)");
    fill(streak, x, y, 0.7 + random() * 2.6, long);
  }
  // the joints between the slabs: deep, filled with sealing, here and there smeared over with black pitch
  const joint = (x, y, w, t) => {
    const flat = w > t, patched = random() < 0.2;
    fill("rgba(30,24,24,0.7)", x - (flat ? 0 : 1.2), y - (flat ? 1.2 : 0), flat ? w : 2.4, flat ? 2.4 : t);
    fill("rgba(255,248,236,0.3)", x + (flat ? 0 : 1.4), y + (flat ? 1.4 : 0), flat ? w : 1, flat ? 1 : t);
    both(x - (flat ? 0 : 1.5), y - (flat ? 1.5 : 0), flat ? w : 3, flat ? 3 : t, 58);
    if (patched) {
      const from = random() * 0.5, long = 0.2 + random() * 0.5;
      fill("rgba(22,18,20,0.6)", flat ? x + w * from : x - 2.4, flat ? y - 2.4 : y + t * from, flat ? w * long : 4.8, flat ? 4.8 : t * long);
    }
  };
  for (let y = 0; y < floors; y++)
    for (let x = 0; x < cols; x++) joint(x * cw, y * fh, cw, 0), joint(x * cw, y * fh, 0, fh);
  for (let y = 0; y < floors; y++)
    for (let x = 0; x < cols; x++) {
      const px = x * cw + 15, py = y * fh + 18, lit = random() < 0.16, old = random() < 0.4;
      // the niche: the window sits deep in the slab, its upper and left side in shade
      fill("rgba(36,28,28,0.62)", px - 6, py - 7, 54, 55);
      fill("rgba(255,246,232,0.5)", px + 46, py - 4, 3, 52);
      both(px - 6, py - 7, 54, 55, 62, rough);
      const frame = old ? ["#8c6a4c", "#a8947c", "#6c7c78"][Math.floor(random() * 3)] : "#e8e6e2";
      fill(frame, px - 3, py - 3, 48, 50);
      both(px - 3, py - 3, 48, 50, 92, rough);
      // the glass: the sky above, the dark of the room below
      const glass = g.createLinearGradient(px, py, px + 10, py + 44);
      glass.addColorStop(0, lit ? "#ffdc98" : "#8aa4c4");
      glass.addColorStop(0.55, lit ? "#f0ac58" : "#3a4660");
      glass.addColorStop(1, lit ? "#a86430" : "#141a28");
      fill(glass, px, py, 42, 44);
      both(px, py, 42, 44, 74, pane);
      // what hangs behind it: heavy curtains in folds, or a thin white one, a plant on the sill
      const hung = random();
      if (hung < 0.45) {
        const cloth = ["200,176,144", "150,74,64", "214,208,196", "96,122,100", "112,96,140"][Math.floor(random() * 5)];
        for (const side of random() < 0.5 ? [0, 1] : [random() < 0.5 ? 0 : 1]) {
          const wide = 9 + random() * 9;
          for (let k = 0; k < wide; k += 3) fill(`rgba(${cloth},${0.55 + (k % 6 ? 0.25 : 0)})`, side ? px + 42 - k - 3 : px + k, py, 3, 44 - random() * 3);
        }
      } else if (hung < 0.72) {
        for (let k = 0; k < 42; k += 3) fill(`rgba(236,234,228,${0.2 + random() * 0.26})`, px + k, py, 3, 28 + random() * 14);
      }
      if (random() < 0.2) {
        fill("rgba(110,64,44,0.9)", px + 6 + random() * 24, py + 36, 8, 8);
        for (let k = 0; k < 14; k++) blot(px + 8 + random() * 26, py + 30 + random() * 8, 3.5, "40,70,40", 0.8);
      }
      // the mirrored sky lies as a slant band on the pane
      g.fillStyle = `rgba(226,236,255,${0.08 + random() * 0.14})`;
      const lean = random() * 18;
      g.beginPath(), g.moveTo(px + lean, py), g.lineTo(px + lean + 14 + random() * 10, py), g.lineTo(px + lean * 0.3 + 8, py + 44), g.lineTo(px + lean * 0.3, py + 44), g.fill();
      fill("rgba(8,10,20,0.6)", px, py, 42, 4.5);
      fill("rgba(8,10,20,0.45)", px, py, 3, 44);
      // the bars: three ways of dividing a window
      const bars = Math.floor(random() * 3);
      const bar = (bx, by, w, t) => (fill(frame, bx, by, w, t), fill("rgba(20,16,20,0.35)", bx + (w < t ? w : 0), by + (w < t ? 0 : t), w < t ? 0.8 : w, w < t ? t : 0.8), both(bx, by, w, t, 104, rough));
      if (bars === 0) bar(px + 20, py, 3, 44), bar(px, py + 14, 42, 2.6);
      else if (bars === 1) bar(px + 13, py, 2.6, 44), bar(px + 27, py, 2.6, 44);
      else bar(px + 26, py, 3, 44), bar(px + 26, py + 16, 16, 2.4);
      // frost in the lower corners
      for (const corner of [px + 2, px + 40]) if (random() < 0.6) blot(corner, py + 43, 6 + random() * 8, "236,244,255", 0.55);
      // the sill of metal with snow on it, its shadow and the soot the melt water leaves
      fill("#a8a49e", px - 6, py + 47, 54, 4);
      fill("#f2f5fc", px - 5, py + 45 - random(), 52, 3.4);
      fill("rgba(30,22,24,0.55)", px - 5, py + 51, 52, 3);
      both(px - 6, py + 45, 54, 6, 222, icy);
      for (let k = 0; k < 5; k++) {
        const sx = px - 4 + random() * 46, long = 8 + random() * 22, soot = g.createLinearGradient(0, py + 53, 0, py + 53 + long);
        soot.addColorStop(0, `rgba(40,30,28,${0.2 + random() * 0.24})`);
        soot.addColorStop(1, "rgba(40,30,28,0)");
        fill(soot, sx, py + 53, 1.5 + random() * 4, long);
      }
      // an air conditioner under the window, or a panel patched with fresh mortar
      if (cols > 1 && random() < 0.11) {
        fill("rgba(24,18,20,0.45)", px + 10, py + 66, 24, 4);
        fill("#c4c4c8", px + 8, py + 55, 24, 13);
        fill("#585a62", px + 11, py + 57, 10, 9);
        both(px + 8, py + 55, 24, 13, 214, "rgb(0,120,60)");
      } else if (cols > 1 && random() < 0.08) fill("rgba(206,196,180,0.55)", px - 8 + random() * 8, py + 55, 18 + random() * 30, 8 + random() * 14);
    }
  // frost and road dirt low down, the shade of the roof edge on top
  const low = g.createLinearGradient(0, height - fh, 0, height);
  low.addColorStop(0, "rgba(96,84,72,0)");
  low.addColorStop(1, "rgba(96,84,72,0.4)");
  fill(low, 0, height - fh, width, fh);
  fill("rgba(24,18,22,0.4)", 0, 0, width, 5);
  const picture = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  if (far) return new THREE.MeshStandardMaterial({ map: picture(c, true), roughness: 0.86 });
  // the relief as a normal picture, reckoned from the heights
  const from = h.getImageData(0, 0, deep.width, deep.height), to = h.createImageData(deep.width, deep.height), W = deep.width, H = deep.height;
  const at = (x, y) => from.data[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) / 70, dy = (at(x, y + 1) - at(x, y - 1)) / 70, long = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
      to.data[i] = 128 - (dx / long) * 127, to.data[i + 1] = 128 + (dy / long) * 127, to.data[i + 2] = 128 + 127 / long, to.data[i + 3] = 255;
    }
  h.putImageData(to, 0, 0);
  const surface = picture(gloss);
  return new THREE.MeshStandardMaterial({ map: picture(c, true), normalMap: picture(deep), roughnessMap: surface, metalnessMap: surface, roughness: 1, metalness: 1, envMapIntensity: 0.55 }); // (the sky in the glass, without the Sun shining out of a wall that faces away)
}

function add(group, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
const box = (group, w, h, d, material, x, y, z) => add(group, new THREE.BoxGeometry(w, h, d), material, x, y, z);

// all the parts of one thing that share a paint become one piece: a street of thousands of parts is then drawn in one go each
export function fuse(group) {
  group.updateMatrixWorld(true);
  const back = group.matrixWorld.clone().invert(), lots = new Map(), old = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    old.push(o);
    const whole = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    whole.applyMatrix4(back.clone().multiply(o.matrixWorld));
    const many = Array.isArray(o.material), count = whole.attributes.position.count;
    for (const { start, count: long, materialIndex } of many ? o.geometry.groups : [{ start: 0, count, materialIndex: 0 }]) {
      const material = many ? o.material[materialIndex] : o.material;
      if (!lots.has(material)) lots.set(material, { position: [], normal: [], uv: [] });
      const lot = lots.get(material);
      for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
        const from = whole.attributes[name];
        for (let i = start * size; i < (start + long) * size; i++) lot[name].push(from ? from.array[i] : 0);
      }
    }
  });
  for (const o of old) o.removeFromParent();
  for (const [material, lot] of lots) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(lot.position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(lot.normal, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(lot.uv, 2));
    add(group, geometry, material, 0, 0, 0);
  }
  return group;
}

// blocks of flats on both sides; gives back where the windows of the near ones are
export function blocks(scene, height, random) {
  const colours = ["#c4a894", "#aaa6ac", "#c8b488", "#9cacb0", "#b89088"], cache = new Map();
  const skin = (colour, cols, floors, v) => {
    const key = `${colour} ${cols} ${floors} ${v}`;
    if (!cache.has(key)) cache.set(key, wall(colour, cols, floors, 400 + cache.size * 7));
    return cache.get(key);
  };
  const snow = std(0xeef2fa, 0.95), trim = std(0x6c6660, 0.9), rail = std(0x8890a0, 0.6, 0.4), dark = std(0x30261e, 0.8), metal = std(0x404450, 0.5, 0.7);
  const near = [], trimmings = { stone: [], snow: [], ice: [] }, seat = new THREE.Object3D(), houses = new THREE.Group();
  const put = (list, x, y, z, sx, sy, sz) => {
    seat.position.set(x, y, z);
    seat.scale.set(sx, sy, sz);
    seat.updateMatrix();
    list.push(seat.matrix.clone());
  };
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1, -2, -3, -4, -5]) // (the last five stand behind one's back)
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
      houses.add(g);
      if (i >= -2 && i < 4) near.push({ x: x - side * 4.6, z, tall, foot, floors, side });
    }
  scene.add(fuse(houses));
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
  // parked along both kerbs, one waiting in its lane; the first ones far enough to be seen whole on a narrow phone:
  // [side, how far out, how far off, paint]
  const places = [[-1, 5.4, -16, 0], [1, 5.4, -20.5, 1], [1, 2.5, -36, 2], [-1, 5.4, 9, 3], [1, 5.4, 15, 4], [1, 2.5, 24, 5], [-1, 5.5, 27, 2], [1, 5.6, 36, 0]];
  for (let i = 0; i < 9; i++)
    for (const side of [-1, 1]) if (random() >= 0.3 && i > 1) places.push([side, 5.6, -5 - i * 10 - random() * 4]);
  for (const [side, out_, z, own] of places) {
      const x = side * out_, g = new THREE.Group();
      g.position.set(x, height(x, z) - 0.04, z);
      g.userData.car = true;
      // straight along the road, each the way the traffic of its side runs (on the right in Russia)
      g.rotation.y = side * (Math.PI / 2) + (random() - 0.5) * 0.05;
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
      scene.add(fuse(g));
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
  const plane = new THREE.PlaneGeometry(11, 240, 20, 480).rotateX(-Math.PI / 2).translate(0, 0, -35);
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
  const trees = [], rows = Array.from({ length: phone ? 8 : 10 }, (_, i) => i).concat([-1, -2, -3, -4]);
  for (const i of rows)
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
    const bank = new THREE.PlaneGeometry(1, 1, 24, phone ? 710 : 1290), at = bank.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) + 0.5, z = 73 - (at.getY(i) + 0.5) * 215, x = side * (6.5 + u * 2.3);
      const swell = Math.sin(u * Math.PI) ** 0.8 * (0.3 + noise(z / 2.6, side * 5) * 0.55 + noise(z / 0.7, u * 4) * 0.14);
      at.setXYZ(i, x, height(x, z) - 0.03 + swell * (1 + (noise(u * 9 + side, z / 0.35) - 0.5) * 0.3), z);
    }
    bank.computeVertexNormals();
    const snowBank = new THREE.Mesh(bank, new THREE.MeshStandardMaterial({ color: 0xeef1f8, roughness: 0.82, side: THREE.DoubleSide }));
    snowBank.receiveShadow = snowBank.castShadow = true;
    scene.add(snowBank);
  }
  const count = phone ? 180 : 310, mesh = new THREE.InstancedMesh(lump, std(0xdfe4f0, 0.95), count), o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, x = side * (7.1 + random() * 0.9), z = 55 - random() * 183, size = 0.3 + random() * 0.55;
    o.position.set(x, height(x, z) - size * 0.12, z);
    o.scale.set(size, size * 0.55, size * (1 + random()));
    o.rotation.y = random() * 6.3;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}

// people in the winter morning; each in three postures (going about, looking up at the trail, ducking when the blast comes)
export function people(scene, height, random, phone) {
  const coats = [0x8c2e28, 0x2c4068, 0x3e4434, 0x6e4a2a, 0x202228, 0x585c66], scarves = [0xb83830, 0xd8b048, 0x3c7890, 0xd8d4cc], caps = [0x4a3626, 0x2a211c, 0x7a6248, 0x9c3c34, 0x35506c];
  // [x, z, which way the face is turned, size, going about, looking up]: two talking beside the first car, one by the second, a child at a grown-up's hand, others further off
  return [
    [-3.5, -8.6, Math.PI / 2 + 0.25, 1, "stand", "point"], [-2.65, -8.9, -Math.PI / 2 - 0.2, 0.95, "hold", "camera"], [3.3, -11.5, Math.PI - 0.5, 1.02, "stand", "shade"], [-4.2, -18, Math.PI + 0.2, 0.98, "stand", "stand"],
    [-3.65, -18.1, Math.PI - 0.1, 0.68, "stand", "point"], [3.7, -29, Math.PI + 0.4, 1.02, "hold", "camera"], [-7.9, -31, Math.PI - 0.6, 1, "stand", "shade"], [8.1, -26, Math.PI + 0.5, 0.96, "stand", "stand"],
  ].map(([x, z, face, size, calm, up], i) => {
    const g = new THREE.Group(), child = size < 0.8, fur = !child && i % 2 === 0, woman = i % 3 === 1;
    const clothes = { coat: coats[(i * 5 + 1) % coats.length], legs: 0x26242a, skin: 0xc08a6c, tall: size, child, seed: i + 3, step: phone ? 0.033 : 0.027, winter: { fur, cap: caps[(i * 2 + 3) % caps.length], scarf: scarves[i % scarves.length], mitten: 0x1c1814, hem: woman ? 0.42 : 0.62 } };
    g.userData.postures = [calm, up, "duck"].map((pose, k) => {
      const body = person({ ...clothes, pose, back: k === 1 ? 1 : 0, step: clothes.step * (k ? 1.35 : 1) }); // (the other postures are seen only for a while)
      body.visible = k === 0;
      g.add(body);
      return body;
    });
    g.position.set(x, height(x, z) - 0.02, z);
    g.rotation.y = face + Math.PI; // (the figure looks along its own -z)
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
  const far = ["#a89c98", "#969cac", "#b0a488", "#9c9498"].map((colour, i) => wall(colour, 8, 6, 700 + i * 11, true));
  for (let i = 0; i < 22; i++) {
    const x = (random() - 0.5) * 160, z = -170 - random() * 60, tall = 7 + random() * 16;
    const wide = 6 + random() * 9;
    box(scene, wide, tall, 6, far[i % far.length], x, height(x, z) + tall / 2 - 0.5, z);
  }
  // behind one's back the street ends at a few blocks that stand across it, and the town goes on beyond them
  const tints = ["#c4a894", "#aaa6ac", "#c8b488", "#9cacb0", "#b89088"], roof = std(0xeef2fa, 0.95), across = new THREE.Group();
  [[-21, 86, 6, 7], [-4, 94, 7, 9], [13, 88, 6, 5], [29, 80, 5, 7], [-38, 74, 5, 5], [-2, 128, 9, 9], [34, 122, 7, 7], [-36, 126, 7, 5]].forEach(([x, z, cols, floors], i) => {
    const wide = cols * 2.1, tall = floors * 2.2 + 0.8, face = wall(tints[i % tints.length], cols, floors, 800 + i * 13, i > 4), foot = height(x, z) - 0.4;
    box(across, wide, tall, 9, [face, face, roof, roof, face, face], x, foot + tall / 2, z);
    box(across, wide + 0.5, 0.35, 9.5, roof, x, foot + tall + 0.17, z);
  });
  for (let i = 0; i < 20; i++) {
    const x = (random() - 0.5) * 190, z = 160 + random() * 60, tall = 8 + random() * 17, wide = 7 + random() * 9;
    box(across, wide, tall, 6, far[i % far.length], x, height(x, z) + tall / 2 - 0.5, z);
  }
  // and where the street ahead runs into the depth stands a long block of many stairways: a taller part in the middle, wings set
  // forward and back, balconies one above the other, doors, stair heads and aerials on the roof; lower houses beside it
  const clear = (m) => { // (the haze takes less of it: it is the end one looks at)
    m.onBeforeCompile = (shader) => (shader.fragmentShader = shader.fragmentShader.replace("#include <fog_fragment>", `#ifdef USE_FOG
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * 0.28));
    #endif`));
    m.customProgramCacheKey = () => "clear-haze";
    return m;
  };
  const stone = clear(std(0x6c6660, 0.9)), white = clear(std(0xeef2fa, 0.95)), sheet = clear(std(0x8890a0, 0.6, 0.4)), door = clear(std(0x30261e, 0.8));
  [ // [x, z, window columns, floors, colour]
    [0, -160, 6, 12, "#c8b488"], [-18.5, -156, 9, 9, "#b89088"], [18.5, -163, 9, 9, "#9cacb0"], [-39, -150, 7, 5, "#aaa6ac"], [38, -152, 7, 7, "#c4a894"],
  ].forEach(([x, z, cols, floors, colour], i) => {
    const wide = cols * 2.1, tall = floors * 2.2 + 0.8, foot = height(x, z) - 0.5, front = z + 4.5;
    const face = clear(wall(colour, cols, floors, 910 + i * 17));
    box(across, wide, tall, 9, [stone, stone, white, stone, face, face], x, foot + tall / 2, z);
    box(across, wide + 0.5, 0.35, 9.5, white, x, foot + tall + 0.17, z);
    box(across, wide + 0.2, 1.1, 9.2, stone, x, foot + 0.55, z);
    for (let col = 1; col < cols; col += 3) {
      const bx = x - wide / 2 + (col + 0.5) * 2.1;
      for (let f = 1; f < floors; f++) {
        const by = foot + tall - 0.4 - (floors - f) * (tall / floors), closed = random() < 0.4;
        box(across, 1.9, 0.12, 0.8, stone, bx, by + 0.3, front + 0.4);
        box(across, 1.9, closed ? 1.6 : 0.75, 0.08, closed ? sheet : stone, bx, by + (closed ? 1.15 : 0.72), front + 0.77);
        box(across, 1.96, 0.09, 0.86, white, bx, by + (closed ? 2.0 : 1.14), front + 0.4);
      }
      // the door of the stairway, its little roof, and on top the stair head with an aerial
      box(across, 1.3, 2.1, 0.12, door, bx + 2.1, foot + 1.5, front + 0.06);
      box(across, 2, 0.14, 1.3, white, bx + 2.1, foot + 2.8, front + 0.65);
      box(across, 2.6, 1.7, 3, stone, bx, foot + tall + 1.1, z);
      box(across, 2.8, 0.2, 3.2, white, bx, foot + tall + 2.05, z);
      const high = 1.2 + random() * 1.8;
      box(across, 0.07, high, 0.07, door, bx + 0.8, foot + tall + 2.1 + high / 2, z);
      box(across, 0.9, 0.06, 0.06, door, bx + 0.8, foot + tall + 2.1 + high, z);
    }
  });
  scene.add(fuse(across));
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
