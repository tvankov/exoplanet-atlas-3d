// Rock crystal as it grows: six-sided prisms with the true angle of quartz at their tips (38.2 degrees), milky at the root,
// clear towards the point. The light is followed through the inside: bent as it enters, thrown back by the faces, bent again as it leaves.
import * as THREE from "three";
import { V, rand } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";

const TIP = (38.2 * Math.PI) / 180, FACES = 13;

// one crystal, given by its faces alone: [direction, distance from the middle of the root]
function habit(random, slim) {
  const planes = [], turn = random() * 6;
  for (let k = 0; k < 6; k++) { const a = turn + (k * Math.PI) / 3; planes.push([V(Math.cos(a), 0, Math.sin(a)), slim * (0.8 + random() * 0.36)]); }
  // three great and three small faces at the point, never quite even
  for (let k = 0; k < 6; k++) { const a = turn + (k * Math.PI) / 3; planes.push([V(Math.cos(a) * Math.cos(TIP), Math.sin(TIP), Math.sin(a) * Math.cos(TIP)), Math.sin(TIP) * (k % 2 ? 1.02 + random() * 0.1 : 0.94 + random() * 0.1)]); }
  planes.push([V(0, -1, 0), 0]);
  return planes;
}
// the body that these faces enclose
function body(planes) {
  const at = [], normals = [];
  for (const [n, d] of planes) {
    const u = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize(), w = n.clone().cross(u);
    let ring = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => n.clone().multiplyScalar(d).addScaledVector(u, a).addScaledVector(w, b));
    for (const [m, e] of planes) {
      if (m === n) continue;
      const next = [];
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], a = p.dot(m) - e, b = q.dot(m) - e;
        if (a <= 1e-9) next.push(p);
        if (a * b < 0) next.push(p.clone().lerp(q, a / (a - b)));
      });
      ring = next;
      if (ring.length < 3) break;
    }
    for (let i = 1; i + 1 < ring.length; i++) {
      const [a, b, c] = [ring[0], ring[i], ring[i + 1]], right = b.clone().sub(a).cross(c.clone().sub(a)).dot(n) > 0;
      for (const p of right ? [a, b, c] : [a, c, b]) at.push(p.x, p.y, p.z), normals.push(n.x, n.y, n.z);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shape.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return shape;
}

export function quartz(scene, clusters, height, rock, block, core) {
  const random = rand(1618), habits = [0.095, 0.115, 0.14, 0.165, 0.2].map((slim) => habit(random, slim)), grown = habits.map(() => []);
  const uniforms = { uNoise: { value: filmNoise() }, uLow: { value: 0 }, uOn: { value: 0 }, uSun: { value: V(0, 0, -1) }, uCore: { value: core }, uAmbient: { value: new THREE.Color() }, uKey: { value: new THREE.Color() }, uMany: { value: new THREE.Color() } };
  const seat = new THREE.Object3D(), up = V(0, 1, 0), hosts = [];
  for (const [x, z, size, lean = 0] of clusters) {
    const y = Math.min(height(x, z), height(x + size * 0.4, z), height(x - size * 0.4, z), height(x, z + size * 0.4)) - size * 0.06, wide = size * 0.62;
    // the rock they sit on; every root lies in its skin, so that none hangs in the air
    seat.position.set(x, y - wide * 0.05, z), seat.rotation.set(0.2, hosts.length * 2.1, 0.1), seat.scale.set(wide, wide * 0.62, wide * 0.92), seat.updateMatrix();
    const host = seat.matrix.clone(), inward = host.clone().invert(), p = block.attributes.position, probe = V(0, 0, 0), best = V(0, 0, 0);
    hosts.push(host);
    const skin = (way) => {
      const d = way.clone().transformDirection(inward).normalize();
      let near = -2;
      for (let i = 0; i < p.count; i++) { probe.fromBufferAttribute(p, i); const c = probe.dot(d) / probe.length(); if (c > near) (near = c), best.copy(probe); }
      return best.clone().applyMatrix4(host);
    };
    const main = V(lean, 1, 0.25 * (random() - 0.2)).normalize();
    // a few great ones, some middling, and a crust of small ones all over the rock they sit on
    for (let i = 0; i < 150; i++) {
      const great = i < 4, middle = i < 20, spread = great ? 0.34 : middle ? 0.75 : 1.25;
      const way = main.clone().add(V((random() - 0.5) * 2, (random() - 0.35) * 0.5, (random() - 0.5) * 2).multiplyScalar(spread)).normalize();
      if (way.y < 0.08) way.y = 0.08 + random() * 0.3, way.normalize();
      const long = size * (great ? 0.72 + random() * 0.5 - i * 0.07 : middle ? 0.26 + random() * 0.32 : 0.045 + random() ** 2 * 0.15);
      const root = skin(way).addScaledVector(way, -long * 0.14 - 0.012 * size);
      const axis = way.clone().add(V(random() - 0.5, random() * 0.3, random() - 0.5).multiplyScalar(great ? 0.12 : 0.42)).normalize();
      seat.position.copy(root), seat.quaternion.setFromUnitVectors(up, axis).multiply(new THREE.Quaternion().setFromAxisAngle(up, random() * 6.3)), seat.scale.setScalar(long), seat.updateMatrix();
      grown[great ? i % 3 : middle ? Math.floor(random() * 4) : 1 + Math.floor(random() * 4)].push(seat.matrix.clone());
    }
  }
  const bed = new THREE.InstancedMesh(block, rock, hosts.length);
  hosts.forEach((m, i) => bed.setMatrixAt(i, m));
  bed.castShadow = bed.receiveShadow = true, bed.frustumCulled = false;
  scene.add(bed);

  habits.forEach((planes, h) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uFace: { value: planes.map(([n, d]) => new THREE.Vector4(n.x, n.y, n.z, d)) } },
      vertexShader: `varying vec3 vP, vN, vEye; flat varying vec3 vA, vB, vC; flat varying float vOwn;
        void main() {
          mat4 m = modelMatrix * instanceMatrix; mat3 r = mat3(m); float s2 = dot(r[0], r[0]);
          vP = position; vN = normal; vEye = (cameraPosition - m[3].xyz) * r / s2;
          float s = inversesqrt(s2); vA = r[0] * s; vB = r[1] * s; vC = r[2] * s;
          vOwn = fract(m[3].x * 7.13 + m[3].z * 3.71) * 40.0;
          gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec4 uFace[${FACES}]; uniform vec3 uSun, uCore, uAmbient, uKey, uMany; uniform float uLow, uOn;
        varying vec3 vP, vN, vEye; flat varying vec3 vA, vB, vC; flat varying float vOwn; ${FILM}
        // what lies round about: the evening or the thousand suns above, the lit ground below
        vec3 around(vec3 d) {
          float y = max(d.y, 0.0), a = acos(clamp(dot(d, uSun), -1.0, 1.0)), c = acos(clamp(dot(d, uCore), -1.0, 1.0));
          vec3 even = mix(vec3(1.1, 0.42, 0.12), vec3(0.24, 0.16, 0.34), smoothstep(0.0, 0.3, y)); even = mix(even, vec3(0.03, 0.05, 0.16), smoothstep(0.2, 0.8, y));
          even += vec3(1.6, 0.75, 0.25) * exp(-a * 3.2) + vec3(16.0, 8.0, 3.0) * smoothstep(0.045, 0.02, a);
          vec3 night = vec3(0.02, 0.02, 0.034) + vec3(0.09, 0.066, 0.04) * exp(-c * 1.9) + vec3(0.9, 0.72, 0.48) * exp(-c * c * 60.0) * uOn;
          float spark = pow(noise(d * 46.0), 14.0); night += mix(vec3(1.0, 0.72, 0.42), vec3(0.8, 0.9, 1.0), noise(d * 21.0)) * spark * 9.0 * exp(-c * 0.8) * uOn;
          vec3 land = vec3(0.21, 0.125, 0.085) * (uAmbient + (uKey * 0.12 + uMany * 0.62) * 0.318);
          land *= 0.45 + 1.1 * noise(d * 11.0) * (0.6 + 0.8 * noise(d * 31.0));
          // the table mountains stand dark along the horizon
          float rim = 0.05 + 0.13 * smoothstep(0.42, 0.52, noise(vec3(d.xz * 3.1, 5.0)));
          return mix(land, mix(land * 0.5, mix(even, night, uLow), smoothstep(rim - 0.01, rim + 0.01, d.y)), smoothstep(-0.03, 0.03, d.y));
        }
        // milk at the root, thin veils of tiny bubbles higher up
        float milk(vec3 p) {
          float n = noise(p * 7.0 + vOwn) * 0.6 + noise(p * 17.0 + vOwn) * 0.4, v = noise(p * vec3(9.0, 4.0, 9.0) + vOwn * 1.7) * 0.65 + noise(p * vec3(26.0, 13.0, 26.0) + vOwn) * 0.35;
          return 10.0 * (1.0 - smoothstep(0.02, 0.44, p.y + (n - 0.5) * 0.5)) + 5.5 * smoothstep(0.62, 0.76, v) + 0.35;
        }
        vec3 world(vec3 d) { return normalize(vA * d.x + vB * d.y + vC * d.z); }
        void main() {
          vec3 n = normalize(vN), view = normalize(vP - vEye);
          // the sides carry fine steps straight across, as quartz has them; the point is smoother
          float side = 1.0 - smoothstep(0.1, 0.4, abs(n.y)), lines = noise(vec3(vP.y * 70.0, vOwn, n.x * 5.0)) - 0.5 + (noise(vec3(vP.y * 190.0, vOwn, n.z * 5.0)) - 0.5) * 0.6;
          float seen = 1.0 - smoothstep(0.004, 0.02, fwidth(vP.y));
          vec3 face = normalize(n + vec3(0.0, lines * 0.16 * side * seen, 0.0) + (vec3(noise(vP * 13.0 + vOwn), noise(vP * 13.0 + 9.0), noise(vP * 13.0 + 21.0)) - 0.5) * 0.03);
          if (dot(face, view) > -0.02) face = normalize(face - view * (dot(face, view) + 0.02));
          float first = 0.045 + 0.955 * pow(1.0 - max(0.0, -dot(view, face)), 5.0);
          vec3 col = around(world(reflect(view, face))) * first;
          vec3 light = uAmbient + (uKey * (0.35 + 0.65 * max(0.0, dot(world(n), uSun))) + uMany * (0.35 + 0.65 * max(0.0, dot(world(n), uCore)))) * 0.318;
          vec3 way = refract(view, face, 1.0 / 1.544), at = vP - n * 0.0005, left = vec3(1.0 - first);
          for (int bounce = 0; bounce < 4; bounce++) {
            float far = 9.0; vec3 wall = vec3(0.0, 1.0, 0.0);
            for (int k = 0; k < ${FACES}; k++) { float s = dot(uFace[k].xyz, way); if (s > 1e-4) { float t = (uFace[k].w - dot(uFace[k].xyz, at)) / s; if (t < far && t > -1e-3) { far = t; wall = uFace[k].xyz; } } }
            far = clamp(far, 0.0, 2.0);
            if (bounce < 3) for (int i = 0; i < 3; i++) {
              vec3 p = at + way * far * (float(i) + 0.5) / 3.0;
              float gone = 1.0 - exp(-milk(p) * far / 3.0);
              vec3 stain = mix(vec3(0.78, 0.5, 0.33), vec3(0.88, 0.87, 0.84), smoothstep(0.02, 0.3, p.y + noise(p * 9.0 + vOwn) * 0.12));
              col += left * gone * stain * light * 1.05; left *= 1.0 - gone;
            }
            at += way * far;
            if (wall.y < -0.5) { col += left * vec3(0.17, 0.1, 0.07) * light; left = vec3(0.0); break; } // (the root: rock)
            vec3 out_ = refract(way, -wall, 1.544);
            float back = dot(out_, out_) < 0.01 ? 1.0 : 0.045 + 0.955 * pow(1.0 - max(0.0, dot(out_, wall)), 5.0);
            if (back < 1.0) col += left * (1.0 - back) * around(world(out_));
            left *= back; way = reflect(way, wall); at -= wall * 0.0005;
          }
          col += left * light * 0.12;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.InstancedMesh(body(planes), material, grown[h].length);
    grown[h].forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true, mesh.frustumCulled = false;
    scene.add(mesh);
  });
  return uniforms;
}
