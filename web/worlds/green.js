// Grass and reeds: tufts of thin bent blades, each a little different in green, that move in the wind.
import * as THREE from "three";
import { V, rand } from "./kit.js";

// one tuft: `n` blades that fan out from the foot; the tips hang over. wide: of a blade in m (the tuft is 1 m tall and scaled)
function tuftShape(n, { wide = 0.02, lean = 0.5, spread = 0.18, seeds = 0, random }) {
  const pos = [], nor = [], col = [], index = [], S = 5;
  for (let b = 0; b < n; b++) {
    const a = random() * 6.2832, out = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(V(0, 1, 0), (random() - 0.5) * 1.6), foot = out.clone().multiplyScalar(random() * spread), tall = 0.55 + random() * 0.45, bend = lean * (0.25 + random()), own = 0.75 + random() * 0.5, dry = random() < 0.22 ? 1 : 0, start = pos.length / 3;
    for (let i = 0; i <= S; i++) {
      const u = i / S, w = wide * (1 - u ** 2.2) * 0.5, x = out.x * bend * u * u * tall + foot.x, z = out.z * bend * u * u * tall + foot.z, y = tall * (u - 0.32 * bend * u * u * u);
      pos.push(x - side.x * w, y, z - side.z * w, x + side.x * w, y, z + side.z * w);
      const n_ = V(out.x * -0.5, 0.75, out.z * -0.5).normalize();
      nor.push(...n_.toArray(), ...n_.toArray());
      // dark at the foot, light and a little yellow at the tip
      const l = (0.32 + 0.85 * u) * own, c = [l * (0.9 + 0.35 * u + dry * 0.75), l * (1 + dry * 0.28), l * (0.62 - 0.1 * u + dry * 0.25)];
      col.push(...c, ...c);
      if (i < S) { const k = start + i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    // a brown seed head on some stalks
    if (random() < seeds) {
      const k = pos.length / 3, x = foot.x + out.x * bend * 0.72 * tall, z = foot.z + out.z * bend * 0.72 * tall, y = tall * (0.9 - 0.2 * bend), r = wide * 0.75;
      for (let j = 0; j <= 4; j++) for (let q = 0; q < 6; q++) {
        const t = (q / 6) * 6.2832, w = r * Math.sin(((j + 0.35) / 4.7) * 3.1416);
        pos.push(x + Math.cos(t) * w, y + j * 0.028, z + Math.sin(t) * w), nor.push(Math.cos(t), 0.2, Math.sin(t)), col.push(1.05, 0.62, 0.42);
        if (j < 4) { const p = k + j * 6 + q, o = k + j * 6 + ((q + 1) % 6); index.push(p, o, p + 6, o, o + 6, p + 6); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)), g.setIndex(index);
  return g;
}

// places: [x, y, z, tall] each. Returns { mesh, uniforms }; set uniforms.uTime for the wind
export function grass(scene, places, { colour = 0x5a6a30, blades = 9, wide = 0.02, lean = 0.5, spread = 0.18, wind = 0.06, seeds = 0, seed = 5, shadow = false } = {}) {
  const random = rand(seed), uniforms = { uTime: { value: 0 }, uWind: { value: wind } };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = "uniform float uTime, uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 own = instanceMatrix[3].xyz; float sway = position.y * position.y * uWind, gust = sin(uTime * 1.3 + own.x * 0.35 + own.z * 0.22) + 0.5 * sin(uTime * 3.1 + own.x * 1.7) + 0.6;
      transformed.x += sway * gust; transformed.z += sway * 0.5 * sin(uTime * 1.9 + own.z);`);
    // (both sides of a blade take the light that falls on the meadow)
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  const mesh = new THREE.InstancedMesh(tuftShape(blades, { wide, lean, spread, seeds, random }), material, places.length), seat = new THREE.Object3D(), c = new THREE.Color(), base = new THREE.Color(colour);
  places.forEach(([x, y, z, tall], i) => {
    seat.position.set(x, y, z), seat.rotation.set((random() - 0.5) * 0.2, random() * 6.2832, (random() - 0.5) * 0.2), seat.scale.set(tall * (0.8 + random() * 0.5), tall, tall * (0.8 + random() * 0.5)), seat.updateMatrix();
    mesh.setMatrixAt(i, seat.matrix), mesh.setColorAt(i, c.copy(base).multiplyScalar(0.75 + random() * 0.55).lerp(new THREE.Color(0x8a7a3c), random() ** 3 * 0.5));
  });
  mesh.frustumCulled = false, mesh.castShadow = shadow, mesh.receiveShadow = true;
  scene.add(mesh);
  return { mesh, uniforms };
}
