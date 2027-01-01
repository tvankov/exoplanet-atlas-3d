// The living things of the day the asteroid came: long-necked dinosaurs as one smooth body each, with scaly skin, a dark back and a pale belly,
// whose necks and tails move; ferns with real leaflets and tiers of old conifers.
import { shared } from "../freemodel.js";
import * as THREE from "three";
import { V, rand, noise, smooth } from "./kit.js";

// scales and folds, drawn across the edges too, so that the picture meets itself without a seam
let skin = null;
function skinMap() {
  if (skin) return skin;
  const n = 512, c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d"), random = rand(337);
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, n, n);
  const wrapped = (x, y, r, draw) => {
    for (const dx of x < r ? [0, n] : x > n - r ? [0, -n] : [0]) for (const dy of y < r ? [0, n] : y > n - r ? [0, -n] : [0]) draw(x + dx, y + dy);
  };
  for (let i = 0; i < 5200; i++) {
    const x = random() * n, y = random() * n, r = 2 + random() ** 2 * 6, v = Math.round(150 + random() * 80);
    wrapped(x, y, r, (px, py) => {
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.strokeStyle = "rgb(60,60,60)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(px, py, r, r * 0.75, 0, 0, 6.2832);
      g.fill();
      g.stroke();
    });
  }
  g.strokeStyle = "rgba(20,20,20,0.55)";
  g.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = random() * n, y = random() * n, long = 30 + random() * 80, bend = (random() - 0.5) * 30;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.quadraticCurveTo(x + dx + bend, y + dy + long * 0.5, x + dx, y + dy + long);
      g.stroke();
    }
  }
  skin = shared(new THREE.CanvasTexture(c));
  skin.wrapS = skin.wrapT = THREE.RepeatWrapping;
  skin.anisotropy = 8;
  return skin;
}

// the way from the nose to the tip of the tail: x, y, z, half width, half height
const SPINE = [
  [0, 6.72, -5.5, 0.07, 0.06], [0, 6.86, -5.15, 0.2, 0.15], [0, 7.02, -4.72, 0.3, 0.27], [0, 6.9, -4.3, 0.2, 0.21], [0, 6.1, -3.7, 0.26, 0.3],
  [0, 4.8, -3.0, 0.4, 0.47], [0, 3.55, -2.2, 0.66, 0.76], [0, 2.8, -1.15, 1.12, 1.1], [0, 2.5, 0.15, 1.3, 1.18], [0, 2.75, 1.4, 1.08, 1.04],
  [0, 2.4, 2.75, 0.62, 0.66], [0, 1.75, 4.2, 0.36, 0.38], [0.3, 1.15, 5.7, 0.19, 0.19], [0.95, 0.85, 7.3, 0.02, 0.02],
];

export function sauropod(size, phone, seed = 1) {
  const group = new THREE.Group();
  const rows = phone ? 90 : 150, around = phone ? 24 : 36;
  const way = new THREE.CatmullRomCurve3(SPINE.map((p) => V(p[0], p[1], p[2])));
  const girth = new THREE.CatmullRomCurve3(SPINE.map((p) => V(p[3], p[4], 0)), false, "catmullrom", 0.3);
  const geometry = new THREE.BufferGeometry();
  const at = new Float32Array((rows + 1) * (around + 1) * 3), uv = new Float32Array((rows + 1) * (around + 1) * 2), col = new Float32Array(at.length), index = [];
  const back = new THREE.Color(0x3c3a24), flank = new THREE.Color(0x7a6a44), belly = new THREE.Color(0xc2b086), c = new THREE.Color();
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j, a = (j / around) * 6.2832 - 1.5708, high = Math.sin(a);
      uv.set([(i / rows) * 6, (j / around) * 3], k * 2);
      c.copy(flank).lerp(back, smooth(high, 0.1, 0.85)).lerp(belly, smooth(-high, 0.25, 0.9));
      // broad bands over the back and mottling all over
      const band = smooth(Math.sin((i / rows) * 70 + noise(i * 0.2, j * 0.3 + seed) * 4), 0.3, 0.9) * smooth(high, -0.1, 0.6);
      c.multiplyScalar((1 - band * 0.35) * (0.78 + noise(i * 0.45 + seed, j * 0.6) * 0.44)).toArray(col, k * 3);
      if (i < rows && j < around) index.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2);
    }
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geometry.setIndex(index);
  const map = skinMap();
  const hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, bumpMap: map, bumpScale: 3 });
  const body = new THREE.Mesh(geometry, hide);
  body.frustumCulled = false;
  group.add(body);
  // the points of the way and its girth, once
  const line = Array.from({ length: rows + 1 }, (_, i) => ({ u: i / rows, p: way.getPoint(i / rows), r: girth.getPoint(i / rows) }));
  const moved = line.map(() => V(0, 0, 0)), along = V(0, 0, 0), side = V(0, 0, 0), top = V(0, 0, 0), up = V(0, 1, 0);
  const eyes = [-1, 1].map(() => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: 0x140c04, roughness: 0.15 }));
    group.add(eye);
    return eye;
  });
  const shape = (now) => {
    const t = now + seed * 2.3;
    line.forEach((s, i) => {
      const neck = Math.max(0, 1 - s.u / 0.42) ** 1.6, tail = Math.max(0, (s.u - 0.64) / 0.36) ** 1.6;
      moved[i].copy(s.p);
      moved[i].x += Math.sin(t * 0.45) * 0.75 * neck + Math.sin(t * 0.9 - s.u * 4) * 0.7 * tail;
      moved[i].y += Math.sin(t * 0.31) * 0.45 * neck + Math.sin(t * 0.22) * 0.02;
    });
    for (let i = 0; i <= rows; i++) {
      along.copy(moved[Math.min(rows, i + 1)]).sub(moved[Math.max(0, i - 1)]).normalize();
      side.crossVectors(up, along).normalize();
      top.crossVectors(along, side);
      const r = line[i].r, m = moved[i];
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * 6.2832 - 1.5708, x = Math.cos(a) * r.x, y = Math.sin(a) * r.y;
        at.set([m.x + side.x * x + top.x * y, m.y + side.y * x + top.y * y, m.z + side.z * x + top.z * y], (i * (around + 1) + j) * 3);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    const head = moved[Math.round(rows * 0.15)];
    eyes.forEach((eye, i) => eye.position.set(head.x + (i ? 0.27 : -0.27), head.y + 0.07, head.z - 0.02));
  };
  // thick legs, with a knee and a broad foot
  const profile = [[0.02, 0], [0.36, 0.01], [0.38, 0.14], [0.25, 0.42], [0.27, 0.9], [0.34, 1.25], [0.3, 1.45], [0.42, 1.95], [0.55, 2.4], [0.4, 2.8]].map(([r, y]) => new THREE.Vector2(r, y));
  const limb = new THREE.LatheGeometry(profile, phone ? 16 : 24);
  const tone = new Float32Array(limb.attributes.position.count * 3);
  for (let i = 0; i < limb.attributes.position.count; i++) {
    const y = limb.attributes.position.getY(i);
    c.copy(flank).lerp(back, 0.45 + smooth(y, 1.2, 2.6) * 0.3).multiplyScalar(0.7 + smooth(y, 0, 1.6) * 0.3).toArray(tone, i * 3);
  }
  limb.setAttribute("color", new THREE.BufferAttribute(tone, 3));
  for (const [x, z, thick, tilt] of [[-0.82, -1.15, 0.92, 0.03], [0.82, -0.95, 0.92, -0.08], [-0.86, 1.3, 1.08, -0.06], [0.86, 1.5, 1.08, 0.07]]) {
    const leg = new THREE.Mesh(limb, hide);
    leg.position.set(x, 0, z);
    leg.scale.set(thick, 1, thick * 1.12);
    leg.rotation.x = tilt;
    group.add(leg);
  }
  group.scale.setScalar(size);
  group.traverse((o) => (o.castShadow = o.receiveShadow = true));
  group.userData.move = shape;
  shape(0);
  return group;
}

// a frond: a bending stalk with leaflets on both sides, darker at its foot; 3 long, rising along y and hanging over towards z
export function fernGeometry() {
  const at = [], col = [], dark = new THREE.Color(0x1d4a18), light = new THREE.Color(0x6a9a34), c = new THREE.Color();
  const stalk = (u) => V(0, u * 2.4 - u * u * 0.35, u * u * 2.1);
  const tri = (a, b, d, u) => {
    for (const p of [a, b, d]) at.push(p.x, p.y, p.z), c.copy(dark).lerp(light, u), col.push(c.r, c.g, c.b);
  };
  for (let i = 1; i < 16; i++) {
    const u = i / 16, foot = stalk(u), next = stalk(u + 0.055), long = 0.72 * Math.sin(u * 2.7 + 0.35) + 0.08;
    for (const side of [-1, 1]) {
      const tip = stalk(u + 0.11).add(V(side * long, -0.2 * long, 0));
      tri(foot, tip, next, u);
    }
    tri(foot.clone().add(V(-0.025, 0, 0)), foot.clone().add(V(0.025, 0, 0)), next, u);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// the forest at the edges of the clearing: old conifers, tier above tier of drooping boughs
export function conifers(scene, height, phone) {
  const count = phone ? 110 : 260, tiers = 7, random = rand(349);
  const bough = new THREE.ConeGeometry(1, 1, 11, 2, true);
  const p = bough.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) {
    const ragged = i % 2 ? 1.25 : 0.7;
    p.setXYZ(i, p.getX(i) * ragged, p.getY(i) - (i % 2) * 0.22, p.getZ(i) * ragged);
  }
  bough.computeVertexNormals();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.3, 1, 7), new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.96 }), count);
  const crowns = new THREE.InstancedMesh(bough, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }), count * tiers);
  const place = new THREE.Object3D(), green = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // to the left and right and behind the landing place; the sight to the sea stays open
    let x, z;
    do {
      x = (random() - 0.5) * 190;
      z = -30 + random() * 110;
    } while ((Math.abs(x) < 12 && z < 22) || (Math.abs(x) < 24 && z < -6 && random() < 0.6));
    const tall = 5 + random() * 8, foot = height(x, z) - 0.3;
    place.position.set(x, foot + tall / 2, z);
    place.scale.set(1, tall, 1);
    place.rotation.set(0, random() * 6.3, 0);
    place.updateMatrix();
    trunks.setMatrixAt(i, place.matrix);
    green.setHSL(0.25 + random() * 0.09, 0.45 + random() * 0.2, 0.13 + random() * 0.1);
    for (let k = 0; k < tiers; k++) {
      const u = k / tiers, wide = (1 - u * 0.8) * tall * 0.24;
      place.position.set(x, foot + tall * (0.34 + u * 0.68), z);
      place.scale.set(wide, tall * 0.13, wide);
      place.rotation.set(0, random() * 6.3, 0);
      place.updateMatrix();
      crowns.setMatrixAt(i * tiers + k, place.matrix);
      crowns.setColorAt(i * tiers + k, green);
    }
  }
  trunks.receiveShadow = crowns.receiveShadow = true;
  trunks.frustumCulled = crowns.frustumCulled = false;
  scene.add(trunks, crowns);
}

// one leaf of a broad-leaved tree, or a blossom, painted on a clear ground
function sprig(blossom) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d"), random = rand(blossom ? 97 : 91);
  for (let i = 0; i < 70; i++) {
    const a = random() * 6.2832, d = random() ** 0.6 * 96, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, turn = random() * 6.2832, long = 17 + random() * 15;
    g.save(), g.translate(x, y), g.rotate(turn);
    g.fillStyle = `hsl(${88 + random() * 36}, ${42 + random() * 26}%, ${17 + random() * 25}%)`;
    g.beginPath(), g.moveTo(-long, 0), g.quadraticCurveTo(0, -long * 0.62, long, 0), g.quadraticCurveTo(0, long * 0.62, -long, 0), g.fill();
    g.strokeStyle = "rgba(210,235,160,0.45)", g.lineWidth = 1.4, g.beginPath(), g.moveTo(-long, 0), g.lineTo(long * 0.8, 0), g.stroke();
    g.restore();
  }
  if (blossom)
    for (let i = 0; i < 7; i++) {
      const x = 60 + random() * 136, y = 60 + random() * 136;
      g.fillStyle = "#f6ece4";
      for (let k = 0; k < 7; k++) g.beginPath(), g.ellipse(x + Math.cos(k * 0.9) * 9, y + Math.sin(k * 0.9) * 9, 10, 5, k * 0.9, 0, 6.3), g.fill();
      g.fillStyle = "#d8a830", g.beginPath(), g.arc(x, y, 4, 0, 6.3), g.fill();
    }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.82 });
}

// broad-leaved trees, flowering shrubs like magnolias, cycads and stands of horsetail
export function flora(scene, height, phone) {
  const random = rand(353), place = new THREE.Object3D(), tone = new THREE.Color();
  const card = new THREE.PlaneGeometry(1, 1);
  const leaves = new THREE.InstancedMesh(card, sprig(false), phone ? 2600 : 6000), blooms = new THREE.InstancedMesh(card, sprig(true), phone ? 500 : 1100);
  const wood = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4c3a28, roughness: 0.95 }), 600);
  let l = 0, b = 0, w = 0;
  const up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
  const limb = (from, to, thick) => {
    if (w >= wood.count) return;
    way.subVectors(to, from);
    place.position.copy(from);
    place.quaternion.setFromUnitVectors(up, way.clone().normalize());
    place.scale.set(thick, way.length(), thick);
    place.updateMatrix();
    wood.setMatrixAt(w++, place.matrix);
  };
  const clump = (mesh, i, at, wide, size) => {
    place.position.set(at.x + (random() - 0.5) * wide, at.y + (random() - 0.5) * wide * 0.7, at.z + (random() - 0.5) * wide);
    place.rotation.set((random() - 0.5) * 1.9, random() * 6.3, (random() - 0.5) * 1.2);
    place.scale.setScalar(size * (0.7 + random() * 0.6));
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    mesh.setColorAt(i, tone.setScalar(0.75 + random() * 0.45));
  };
  // a spot beside the clearing; the middle and the sight to the sea stay open
  const spot = (near, far) => {
    let x, z;
    do {
      const a = random() * 6.2832, d = near + random() * (far - near);
      x = Math.cos(a) * d, z = Math.sin(a) * d;
    } while (z < -30 || (Math.abs(x) < 9 && z < 8));
    return V(x, height(x, z) - 0.1, z);
  };
  for (let t = 0; t < (phone ? 22 : 44); t++) {
    const framing = [[-10, -15], [11, -12]][t], foot = framing ? V(framing[0], height(...framing) - 0.1, framing[1]) : spot(12, 60), tall = 3 + random() * 4, fork = foot.clone().add(V((random() - 0.5) * 0.6, tall * 0.55, (random() - 0.5) * 0.6));
    limb(foot, fork, 0.13 + tall * 0.02);
    for (let k = 0; k < 4; k++) {
      const end = fork.clone().add(V(Math.cos(k * 1.7 + t) * tall * 0.3, tall * (0.2 + random() * 0.3), Math.sin(k * 1.7 + t) * tall * 0.3));
      limb(fork, end, 0.08);
      for (let j = 0; j < (phone ? 14 : 26) && l < leaves.count; j++) clump(leaves, l++, end, tall * 0.42, 0.9);
    }
  }
  for (let t = 0; t < (phone ? 40 : 85); t++) {
    const foot = spot(6, 42), size = 0.5 + random() * 0.9, at = foot.clone().add(V(0, size * 0.55, 0)), flowers = random() < 0.4;
    for (let j = 0; j < (phone ? 10 : 18); j++) {
      if (flowers && b < blooms.count && j % 2) clump(blooms, b++, at, size, size * 0.85);
      else if (l < leaves.count) clump(leaves, l++, at, size, size * 0.85);
    }
  }
  leaves.count = l, blooms.count = b;
  // horsetails: jointed green stems in thick stands
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.022, 1, 5, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 0.8 }), phone ? 420 : 1000);
  let s = 0;
  while (s < stem.count) {
    const at = spot(4, 30), tall = 0.5 + random() * 0.9;
    for (let j = 0; j < 22 && s < stem.count; j++) {
      place.position.set(at.x + (random() - 0.5) * 0.9, at.y, at.z + (random() - 0.5) * 0.9);
      place.rotation.set((random() - 0.5) * 0.25, 0, (random() - 0.5) * 0.25);
      place.scale.set(1, tall * (0.5 + random() * 0.8), 1);
      place.updateMatrix();
      stem.setMatrixAt(s++, place.matrix);
    }
  }
  // cycads: a stubby scaled trunk with a crown of stiff, dark fronds
  const scale = new THREE.MeshStandardMaterial({ color: 0x5c4a30, roughness: 1, flatShading: true });
  const trunk = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2((0.3 - i * 0.008) * (i % 2 ? 1.18 : 0.94), i * 0.075)), 11);
  const stiff = new THREE.MeshStandardMaterial({ color: 0x8aa860, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), frond = fernGeometry();
  for (let t = 0; t < (phone ? 9 : 18); t++) {
    const cycad = new THREE.Group();
    const framed = [[-5.5, -4], [6.5, -8]][t];
    cycad.position.copy(framed ? V(framed[0], height(...framed) - 0.1, framed[1]) : spot(6, 26));
    const body = new THREE.Mesh(trunk, scale);
    body.castShadow = true;
    cycad.add(body);
    for (let k = 0; k < 16; k++) {
      const f = new THREE.Mesh(frond, stiff);
      f.position.y = 1.02;
      f.rotation.set(-0.25 + (k % 3) * 0.3, (k / 16) * 6.2832 + random() * 0.3, 0, "YXZ");
      f.scale.set(0.34, 0.5, 0.55 + random() * 0.25);
      f.castShadow = true;
      cycad.add(f);
    }
    cycad.scale.setScalar(0.8 + random() * 0.7);
    scene.add(cycad);
  }
  for (const mesh of [leaves, blooms, wood, stem]) {
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  wood.count = w;
  wood.castShadow = leaves.castShadow = !phone;
}
