// The night is alive: deer at the shore, a dog by the family, an owl, wild geese, jumping fish, leaves on the wind.
import * as THREE from "three";
import { V, rand, parts } from "./kit.js";

const fur = (color) => new THREE.MeshStandardMaterial({ color, roughness: 1 });
// a body part: an egg, or a limb that tapers from one point to the next
function beast(group) {
  const p = parts(group);
  return {
    egg(at, size, material, turn) { const m = p.add(new THREE.SphereGeometry(1, 18, 14), material, at, turn); m.scale.set(...size); return m; },
    limb(a, b, r1, r2, material) {
      const from = V(...a), way = V(...b).sub(from), m = p.add(new THREE.CylinderGeometry(r2, r1, way.length(), 9), material);
      m.position.copy(from).addScaledVector(way, 0.5), m.quaternion.setFromUnitVectors(V(0, 1, 0), way.clone().normalize());
      p.add(new THREE.SphereGeometry(r2, 8, 6), material, b);
      return m;
    },
    p,
  };
}

// a deer, looking along +x; the neck moves from grazing to watching
function deer(stag) {
  const g = new THREE.Group(), neck = new THREE.Group(), body = beast(g), head = beast(neck), coat = fur(0x6a503a), pale = fur(0xb8ab98), dark = fur(0x2a2018);
  body.egg([0, 0.95, 0], [0.56, 0.27, 0.21], coat), body.egg([0.3, 0.97, 0], [0.3, 0.29, 0.2], coat), body.egg([-0.36, 0.98, 0], [0.27, 0.27, 0.2], coat);
  body.egg([-0.6, 1.0, 0], [0.07, 0.13, 0.09], pale); // (the white flag)
  for (const [x, hind] of [[0.36, 0], [-0.38, 1]]) for (const s of [-1, 1]) {
    const z = s * 0.12, knee = [x + (hind ? -0.11 : 0.04), 0.5, z], hoof = [x + (hind ? -0.03 : 0.03) + s * 0.05, 0.02, z];
    body.limb([x, 0.92, z * 0.8], knee, 0.085, 0.037, coat), body.limb(knee, hoof, 0.033, 0.022, coat), body.limb(hoof, [hoof[0] + 0.02, -0.03, z], 0.028, 0.032, dark);
  }
  neck.position.set(0.47, 1.05, 0);
  head.limb([0, 0, 0], [0.24, 0.44, 0], 0.13, 0.066, coat);
  head.egg([0.31, 0.49, 0], [0.13, 0.085, 0.075], coat), head.limb([0.36, 0.48, 0], [0.5, 0.43, 0], 0.055, 0.03, coat), head.egg([0.52, 0.43, 0], [0.028, 0.025, 0.028], dark);
  for (const s of [-1, 1]) {
    head.egg([0.22, 0.6, s * 0.09], [0.028, 0.1, 0.045], coat, [s * 0.55, 0, 0.3]);
    head.egg([0.37, 0.52, s * 0.064], [0.014, 0.014, 0.008], dark);
    if (!stag) continue;
    const a = [0.27, 0.56, s * 0.05], b = [0.22, 0.76, s * 0.19], c = [0.32, 0.92, s * 0.25];
    head.limb(a, b, 0.019, 0.015, pale), head.limb(b, c, 0.015, 0.006, pale), head.limb(b, [0.36, 0.83, s * 0.17], 0.012, 0.005, pale), head.limb([0.245, 0.66, s * 0.12], [0.34, 0.73, s * 0.1], 0.011, 0.004, pale);
  }
  g.add(neck);
  return { g, neck };
}

// a dog that sits by its people
function hound() {
  const g = new THREE.Group(), neck = new THREE.Group(), tail = new THREE.Group(), body = beast(g), head = beast(neck), end = beast(tail), coat = fur(0x6d4d30), dark = fur(0x1e150e);
  body.egg([0, 0.3, 0], [0.19, 0.27, 0.15], coat, [0, 0, -0.55]), body.egg([-0.14, 0.16, 0], [0.2, 0.15, 0.17], coat);
  for (const s of [-1, 1]) body.limb([0.14, 0.34, s * 0.08], [0.19, 0.01, s * 0.09], 0.05, 0.03, coat), body.egg([0.23, 0.025, s * 0.09], [0.06, 0.03, 0.04], coat), body.egg([0.0, 0.05, s * 0.14], [0.14, 0.05, 0.05], coat);
  neck.position.set(0.12, 0.47, 0);
  head.limb([0, 0, 0], [0.06, 0.14, 0], 0.09, 0.07, coat), head.egg([0.09, 0.18, 0], [0.11, 0.09, 0.085], coat), head.limb([0.14, 0.17, 0], [0.27, 0.15, 0], 0.055, 0.032, coat), head.egg([0.29, 0.155, 0], [0.025, 0.022, 0.025], dark);
  for (const s of [-1, 1]) head.egg([0.05, 0.17, s * 0.095], [0.04, 0.095, 0.018], dark, [s * 0.25, 0, -0.2]), head.egg([0.17, 0.21, s * 0.05], [0.012, 0.012, 0.01], dark);
  tail.position.set(-0.3, 0.14, 0);
  end.limb([0, 0, 0], [-0.3, 0.02, 0], 0.035, 0.014, coat);
  g.add(neck, tail);
  return { g, neck, tail };
}

function owl() {
  const g = new THREE.Group(), neck = new THREE.Group(), body = beast(g), head = beast(neck), coat = fur(0x7a6248), face = fur(0xc7b497), eye = new THREE.MeshBasicMaterial({ color: 0xffb428 }), dark = fur(0x120c08);
  body.egg([0, 0.17, 0], [0.13, 0.2, 0.12], coat), body.egg([0, 0.14, 0.07], [0.09, 0.15, 0.06], face);
  for (const s of [-1, 1]) body.egg([s * 0.115, 0.17, -0.01], [0.04, 0.17, 0.08], coat, [0, 0, s * 0.1]);
  neck.position.set(0, 0.4, 0);
  head.egg([0, 0, 0], [0.125, 0.11, 0.11], coat);
  for (const s of [-1, 1]) head.egg([s * 0.048, 0.005, 0.085], [0.055, 0.06, 0.03], face), head.egg([s * 0.048, 0.01, 0.113], [0.022, 0.022, 0.008], eye), head.egg([s * 0.048, 0.01, 0.122], [0.009, 0.011, 0.004], dark), head.egg([s * 0.085, 0.11, 0], [0.022, 0.06, 0.018], coat, [0, 0, -s * 0.45]);
  head.egg([0, -0.03, 0.115], [0.014, 0.028, 0.018], dark);
  g.add(neck);
  return { g, neck };
}

// a wild goose flying along +x, its wings in two joints
function goose(skin) {
  const g = new THREE.Group(), body = beast(g), wings = [];
  body.egg([0, 0, 0], [0.34, 0.12, 0.12], skin), body.limb([0.26, 0.02, 0], [0.62, 0.06, 0], 0.05, 0.028, skin), body.egg([0.65, 0.065, 0], [0.065, 0.04, 0.04], skin), body.egg([-0.34, 0, 0], [0.13, 0.035, 0.09], skin);
  const feather = (pts) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(Math.PI / 2), skin); return m; };
  for (const s of [-1, 1]) {
    const inner = new THREE.Group(), outer = new THREE.Group();
    inner.add(feather([[0.14, 0], [0.13, s * 0.42], [-0.12, s * 0.42], [-0.16, 0]]));
    outer.position.z = s * 0.42, outer.add(feather([[0.13, 0], [-0.02, s * 0.3], [-0.19, s * 0.5], [-0.12, 0]]));
    inner.position.z = s * 0.06, inner.add(outer), g.add(inner);
    wings.push({ inner, outer, s });
  }
  return { g, wings };
}

export function wildlife(scene, height, trees, phone) {
  const random = rand(1810), stand = (o, x, z, turn, size = 1) => (o.g.position.set(x, height(x, z) - 0.01, z), (o.g.rotation.y = turn), o.g.scale.setScalar(size), scene.add(o.g), o);
  // a stag, a doe and her young between the fence and the water
  const herd = [stand(deer(true), 3.4, -20.4, 2.9, 1.08), stand(deer(false), 6.3, -21.6, 0.35, 0.95), stand(deer(false), 8.0, -20.6, 2.6, 0.62)];
  const dog = stand(hound(), 3.35, -7.35, 1.95, 0.95);
  // an owl on the thickest branch of the old oak that reaches towards us
  const oak = trees[0], perch = oak.limbs.filter(([a, b, r]) => r > 0.035 && b.y > 2.6 && b.y < 6 && b.x > 0.3 && Math.abs(b.y - a.y) < (b.x - a.x) * 1.2).sort((m, n) => n[2] - m[2])[0] ?? oak.limbs.find(([, b]) => b.y > 3);
  const bird = owl(), sit = perch[0].clone().lerp(perch[1], 0.6);
  bird.g.position.set(sit.x, sit.y + perch[2] * 0.85 - 0.02, sit.z), oak.mesh.add(bird.g);
  // geese that the light has woken, in their wedge over the lake
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2a2e, roughness: 1, side: THREE.DoubleSide });
  const flock = Array.from({ length: 11 }, (_, i) => { const o = goose(dark), rank = Math.ceil(i / 2), s = i % 2 ? 1 : -1; o.g.scale.setScalar(1.6); scene.add(o.g); return { ...o, back: rank * 1.7 + random() * 0.4, side: s * rank * 1.25, lift: random() * 0.5, beat: random() * 6 }; });
  // a fish that leaps now and then, and the rings it leaves
  const scales = new THREE.MeshStandardMaterial({ color: 0xc8d4e0, roughness: 0.3, metalness: 0.7, emissive: 0x2a3440 });
  const leaps = [[3, 9, -30], [8.5, -3, -38], [14, 17, -33], [21, 2, -27], [27, 24, -45], [33, -8, -31], [39, 11, -29], [45, 5, -41], [51, 19, -36]].map(([at, x, z]) => {
    const fish = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), scales);
    fish.scale.set(0.26, 0.07, 0.04);
    const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fb8d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); r.position.set(x, -0.18, z), scene.add(r); return r; });
    scene.add(fish);
    return { at, x, z, fish, rings };
  });
  // the last leaves of the year, tumbling on the wind
  const n = phone ? 110 : 190, leaf = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 5), new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), n);
  const drift = Array.from({ length: n }, () => ({ x: random() * 30 - 14, y: random(), z: -2 - random() * 18, fall: 0.35 + random() * 0.4, spin: random() * 6, size: 0.035 + random() * 0.035 }));
  const seat = new THREE.Object3D(), tint = new THREE.Color();
  drift.forEach((o, i) => leaf.setColorAt(i, tint.setHSL(0.06 + random() * 0.07, 0.55, 0.22 + random() * 0.2)));
  leaf.frustumCulled = false;
  scene.add(leaf);

  return {
    move(now, flash) {
      // gusts that come and go
      const gust = 0.5 + 0.3 * Math.sin(now * 0.37) + 0.2 * Math.sin(now * 1.13);
      for (const t of trees) t.mesh.rotation.z = (Math.sin(now * 0.9 + t.phase) * 0.006 + Math.sin(now * 2.3 + t.phase * 2) * 0.0025) * (0.4 + gust), t.mesh.rotation.x = Math.sin(now * 0.7 + t.phase) * 0.004 * gust;
      // the deer graze, and lift their heads when the sky flashes
      herd.forEach((d, i) => {
        const cycle = Math.sin(now * 0.23 + i * 2.4), awake = Math.min(1, Math.max(0, (cycle - 0.1) * 3) + Math.min(1, flash * 4));
        d.neck.rotation.z = -2.05 * (1 - awake) + awake * 0.05 + Math.sin(now * 5 + i) * 0.02 * (1 - awake);
        d.neck.rotation.y = awake * Math.sin(now * 0.4 + i) * 0.5;
      });
      dog.tail.rotation.y = Math.sin(now * (flash > 0.1 ? 11 : 3.2)) * (0.25 + gust * 0.2), dog.neck.rotation.z = 0.12 + Math.sin(now * 0.31) * 0.1 + flash * 0.35, dog.neck.rotation.y = Math.sin(now * 0.19) * 0.4;
      // the owl turns its head far round
      bird.neck.rotation.y = Math.sin(now * 0.27) > 0 ? Math.min(1, Math.sin(now * 0.27) * 3) * 1.5 : Math.max(-1, Math.sin(now * 0.27) * 3) * 0.7;
      // the geese cross the sky, low over the water
      const u = ((now - 6 + 57) % 57) / 26;
      for (const o of flock) {
        o.g.visible = u < 1.5;
        o.g.position.set(-42 + u * 80 - o.back, 13 + u * 6 + o.lift + Math.sin(now * 1.3 + o.beat) * 0.25, -48 + o.side + u * 5);
        const b = now * 7.4 + o.beat;
        for (const w of o.wings) w.inner.rotation.x = -w.s * Math.sin(b) * 0.55, w.outer.rotation.x = -w.s * Math.sin(b - 0.9) * 0.6;
      }
      for (const f of leaps) {
        const age = now - f.at, up = age / 0.75;
        f.fish.visible = up > 0 && up < 1;
        f.fish.position.set(f.x + up * 0.9, -0.2 + Math.sin(Math.PI * Math.min(1, Math.max(0, up))) * 0.75, f.z), f.fish.rotation.z = 1.1 - up * 2.2;
        f.rings.forEach((r, k) => {
          const own = age - k * 0.45 - (k ? 0.5 : 0);
          r.visible = own > 0 && own < 4;
          r.scale.setScalar(0.2 + own * 0.85), (r.material.opacity = 0.34 * Math.max(0, 1 - own / 4));
        });
      }
      drift.forEach((o, i) => {
        const fallen = (o.y * 6 + now * o.fall * 0.5) % 6, x = o.x + Math.sin(now * 0.37) * 1.6 + Math.sin(now * 1.4 + o.spin) * 0.35 + fallen * 0.5, floor = height(x, o.z) + 0.03;
        seat.position.set(x, Math.max(floor, floor + 4.6 - fallen), o.z + Math.cos(now * 1.1 + o.spin) * 0.3);
        const down = floor + 4.6 - fallen <= floor;
        seat.rotation.set(down ? -Math.PI / 2 : now * 2.1 + o.spin, down ? 0 : now * 1.3 + o.spin * 2, o.spin), seat.scale.set(o.size, o.size * 0.65, o.size), seat.updateMatrix();
        leaf.setMatrixAt(i, seat.matrix);
      });
      leaf.instanceMatrix.needsUpdate = true;
    },
  };
}
