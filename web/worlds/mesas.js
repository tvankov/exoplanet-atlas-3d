// A land of sandstone, all the way round: table mountains over slopes of scree, towers, a great arch, fallen blocks, rock crystal.
import * as THREE from "three";
import { rand, noise, smooth } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";
import { grass } from "./green.js";
import { quartz } from "./quartz.js";

// Sandstone, reckoned for every point from its place in the world: beds of different hardness, upright joints, dark varnish
// that the rain has drawn down the walls, dust on all that lies flat. Nothing repeats and nothing is stretched.
function sandstone() {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  material.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() };
    s.vertexShader = "varying vec3 vStone, vUp;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
        #endif
        vStone = (modelMatrix * w).xyz; vUp = mat3(modelMatrix) * n; }`);
    s.fragmentShader = `varying vec3 vStone, vUp; float relief; ${FILM}\n` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        {
          vec3 p = vStone; float reach = length(fwidth(p)), flatly = smoothstep(0.45, 0.85, normalize(vUp).y);
          float y = p.y + (noise(vec3(p.xz * 0.035, 3.0)) - 0.5) * 3.4 + (noise(vec3(p.xz * 0.4, 9.0)) - 0.5) * 0.35;
          float thick = noise(vec3(p.xz * 0.008, y * 0.21)), bed = noise(vec3(p.xz * 0.05, y * 1.15 + 20.0)), thin = noise(vec3(p.xz * 0.16, y * 5.2));
          float joint = pow(ridge(vec3(p.xz * 0.42 + (noise(p * 0.35) - 0.5) * 0.5, p.y * 0.045)), 9.0) + 0.5 * pow(ridge(vec3(p.xz * 1.1 + 7.0, p.y * 0.11)), 10.0);
          float worn = film4(p * vec3(1.7, 2.4, 1.7)), grit = film4(p * 9.0), small = 1.0 - smoothstep(0.02, 0.09, reach), mid = 1.0 - smoothstep(0.12, 0.5, reach);
          joint *= (1.0 - flatly) * mid;
          relief = (smoothstep(0.38, 0.56, bed) * 0.3 + (thin - 0.5) * 0.16 * mid) * (1.0 - flatly) - joint * 0.13 + (worn - 0.5) * 0.42 * mid + (grit - 0.5) * 0.085 * small;
          vec3 col = mix(vec3(0.225, 0.092, 0.052), vec3(0.33, 0.175, 0.105), smoothstep(0.3, 0.72, thick));
          col = mix(col, vec3(0.41, 0.265, 0.175), smoothstep(0.62, 0.78, bed) * 0.6);
          col = mix(col, vec3(0.135, 0.066, 0.05), smoothstep(0.36, 0.22, bed) * 0.65);
          col *= 0.86 + 0.28 * mix(0.5, thin, mid);
          // varnish: long dark streaks from the edges down
          float streak = smoothstep(0.5, 0.78, noise(vec3(p.xz * 0.95, p.y * 0.05 + 4.0)) * 0.7 + noise(vec3(p.xz * 3.1, p.y * 0.12)) * 0.3) * (1.0 - flatly);
          col = mix(col, vec3(0.075, 0.042, 0.036), streak * 0.55);
          col = mix(col, vec3(0.27, 0.155, 0.1), flatly * (0.45 + 0.4 * worn));
          col *= (0.72 + 0.56 * worn) * (1.0 - 0.6 * min(joint, 1.0)) * mix(1.0, 0.72 + 0.56 * grit, small);
          diffuseColor.rgb *= col;
        }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          vec3 slope = sign(det) * (dFdx(relief) * a + dFdy(relief) * b);
          normal = normalize(abs(det) * normal - slope * min(1.0, 1.6 * abs(det) / (length(slope) + 1e-9)));
        }`);
  };
  material.customProgramCacheKey = () => "sandstone";
  return material;
}

// the seam where a turned shape closes must take the light as one face
function closed(shape, around, rows) {
  shape.computeVertexNormals();
  const n = shape.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let r = 0; r < rows; r++) {
    const a = r * (around + 1), b = a + around;
    v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z), n.setXYZ(b, v.x, v.y, v.z);
  }
  return shape;
}

// A table mountain or a tower: a slope of scree at the foot, above it an upright wall split into pillars, stepped back once or twice.
function butte(x, foot, z, base, crown, tall, seed, { scree = 0.32, oval = 0.75, fine = 1 }) {
  const around = Math.round(72 * fine), up = Math.round(56 * fine), shape = new THREE.CylinderGeometry(1, 1, 1, around, up), p = shape.attributes.position;
  const step1 = 0.42 + 0.2 * noise(seed, 1), step2 = 0.76 + 0.12 * noise(seed, 5), turn = seed * 1.7, c = Math.cos(turn), s = Math.sin(turn);
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), out = Math.hypot(p.getX(i), p.getZ(i)), ca = Math.cos(a), sa = Math.sin(a);
    const k = Math.max(0, (u - scree) / (1 - scree)), slope = Math.max(0, 1 - u / scree), wall = smooth(k, 0, 0.05);
    // the plan: great bays and noses, then the pillars between the cracks
    const bay = noise(ca * 1.7 + seed, sa * 1.7 + 3) - 0.5, nose = noise(ca * 4.3 + seed, sa * 4.3 + k * 0.5) - 0.5, crack = Math.abs(noise(ca * 9 + seed * 2, sa * 9 + k * 0.35) - 0.5) * 2;
    let r = THREE.MathUtils.lerp(base, crown, k) * (1 + bay * 0.75 + nose * 0.3);
    r *= 1 - wall * (0.1 * (1 - smooth(crack, 0, 0.3)) + 0.075 * smooth(k, step1 - 0.012, step1 + 0.012) + 0.06 * smooth(k, step2 - 0.01, step2 + 0.01) - 0.035 * smooth(k, 0.94, 0.955));
    r += base * slope ** 1.35 * (0.95 + 0.4 * (noise(ca * 6 + seed, sa * 6) - 0.5)) + (noise(ca * 15 + seed, u * 26 + sa * 15) - 0.5) * base * 0.05;
    const rim = u > 0.97 ? (noise(ca * out * 2.6 + seed, sa * out * 2.6) - 0.6) * Math.min(tall * 0.1, base * 0.22) : 0;
    const px = ca * out * r, pz = sa * out * r * oval;
    p.setXYZ(i, x + px * c - pz * s, foot + u * tall + rim, z + px * s + pz * c);
  }
  return closed(shape, around, up + 1);
}

// an arch left standing where the wind has eaten through a wall: heavy feet, a leaner bridge, squared by its joints
function arch(x, foot, z, half, tall, turn, fine) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, y) => new THREE.Vector3(x + u * c, foot + y, z + u * s);
  const path = new THREE.CatmullRomCurve3([at(-half * 1.2, -4), at(-half * 1.02, tall * 0.46), at(-half * 0.8, tall * 0.86), at(-half * 0.2, tall * 1.0), at(half * 0.62, tall * 0.93), at(half * 1.15, tall * 0.8), at(half * 1.35, tall * 0.4), at(half * 1.4, -4)]);
  const n = Math.round(170 * fine), m = Math.round(48 * fine), shape = new THREE.TubeGeometry(path, n, 1, m), p = shape.attributes.position, v = new THREE.Vector3(), mid = new THREE.Vector3(), deep = new THREE.Vector3(-s, 0, c), flat = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    path.getPointAt(i / n, mid);
    const u = i / n, low = Math.abs(u - 0.5) * 2, thick = tall * (0.105 + 0.12 * low ** 2.4 + (u < 0.5 ? 0.035 * low : 0));
    for (let k = 0; k <= m; k++) {
      const j = i * (m + 1) + k;
      v.fromBufferAttribute(p, j).sub(mid);
      const across = v.dot(deep), a = Math.acos(THREE.MathUtils.clamp(across, -1, 1)) * (flat.crossVectors(v, deep).y > 0 ? 1 : -1);
      const square = 1 / (Math.abs(Math.cos(a)) ** 3.4 + Math.abs(Math.sin(a)) ** 3.4) ** (1 / 3.4);
      const y = mid.y + v.y * thick, bump = (noise(u * 9 + Math.cos(a) * 1.4, Math.sin(a) * 1.4 + 5) - 0.5) * 0.5 + (noise(u * 31, Math.cos(a) * 3 + Math.sin(a) * 2) - 0.5) * 0.2 + (noise(y * 0.7, 7) - 0.5) * 0.16;
      v.multiplyScalar(thick * square * (1 + bump)).addScaledVector(deep, across * thick * 0.55).add(mid), p.setXYZ(j, v.x, v.y, v.z);
    }
  }
  return closed(shape, m, n + 1);
}

// a fallen block: rock breaks along planes, so each is what some random cuts have left of a ball
function broken(seed, detail) {
  const random = rand(seed), shape = new THREE.IcosahedronGeometry(1, detail), p = shape.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 13 }, () => [new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.52 + random() * 0.34]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // (softly the smallest of all cuts: the edges are knocked round)
    let sum = 0;
    for (const [n, d] of cuts) { const along = v.dot(n); if (along > 0.02) sum += (along / d) ** 14; }
    const r = Math.min(1.1, sum ** (-1 / 14)) * (1 + (noise(v.x * 5 + seed, v.y * 5 + v.z * 4) - 0.5) * 0.09);
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  // the ball has a corner for every triangle: join them, or every triangle would show
  const sums = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  shape.computeVertexNormals();
  const n = shape.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sums.get(k) ?? new THREE.Vector3(); sums.set(k, s.add(v.fromBufferAttribute(n, i))); }
  for (let i = 0; i < p.count; i++) v.copy(sums.get(key(i))).normalize(), n.setXYZ(i, v.x, v.y, v.z);
  return shape;
}

export function badlands(scene, height, phone, core) {
  const random = rand(907), stone = sandstone(), rubble = [];
  const put = (shape) => { const mesh = new THREE.Mesh(shape, stone); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); };
  const lowest = (x, z, r) => Math.min(height(x, z), ...[0, 0.785, 1.57, 2.36, 3.14, 3.93, 4.71, 5.5].map((a) => height(x + Math.cos(a) * r, z + Math.sin(a) * r)));
  const wet = (x, z, r = 0) => Math.hypot((x + 4) / (70 + r), (z + 56) / (40 + r)) < 1.02;
  const drop = (x, z, s) => { if (!wet(x, z, -4) && Math.hypot(x, z) > 7) rubble.push([x, z, s]); };
  const rise = (x, z, base, crown, tall, seed, o = {}) => {
    const near = Math.hypot(x, z) < 95;
    put(butte(x, lowest(x, z, base * 2) - 0.8, z, base, crown, tall, seed, { fine: phone ? (near ? 0.8 : 0.6) : near ? 1.5 : 1, ...o }));
    for (let i = 0; i < (phone ? 14 : 30); i++) { const a = random() * 6.3, d = base * (1.35 + random() ** 2 * 2), s = 0.18 + random() ** 4 * Math.min(3.2, base * 0.4); drop(x + Math.cos(a) * d, z + Math.sin(a) * d, s); }
  };
  // towers left over from older table mountains, by twos and threes
  for (const [x, z, tall, base] of [[-40, 2, 21, 3.4], [-47, 9, 14, 3], [38, -10, 17, 3], [45, -3, 25, 4.2], [-30, 41, 19, 3.6], [29, 44, 23, 3.8], [36, 50, 13, 3], [66, 26, 30, 5.4], [-84, -40, 27, 5], [-93, -32, 18, 4], [80, -50, 24, 4.6], [6, 68, 28, 4.6]]) rise(x, z, base, base * 0.6, tall, x + z * 0.3, { scree: 0.2, oval: 0.62 });
  // table mountains all round, and behind them paler ones, the farther the greater
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.28 + random() * 0.22, d = 150 + random() * 60, ahead = Math.cos(a) > 0.9, base = 17 + random() * 19;
    rise(Math.sin(a) * d, -Math.cos(a) * d, base, base * (0.82 + random() * 0.1), (ahead ? 20 : 34) + random() * 22, 11 + i * 3, { oval: 0.5 + random() * 0.4 });
  }
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + random() * 0.3, d = 290 + random() * 110, base = 34 + random() * 52;
    put(butte(Math.sin(a) * d, -9, -Math.cos(a) * d, base, base * 0.86, 42 + random() * 40, 70 + i * 5, { scree: 0.4, oval: 0.4 + random() * 0.4, fine: phone ? 0.55 : 0.8 }));
  }
  put(arch(36, height(36, -108) - 1, -108, 17, 27, -0.22, phone ? 0.7 : 1));
  rise(65, -115, 12, 9.5, 31, 33, { oval: 0.42, scree: 0.22 }); // (the wall that the arch still leans on)
  // the slabs that once closed the arch, and blocks strewn over the plain
  for (let i = 0; i < 26; i++) drop(36 + (random() - 0.5) * 34, -106 + (random() - 0.5) * 14, 0.5 + random() ** 3 * 2.6);
  for (let i = 0; i < (phone ? 90 : 190); i++) { const a = random() * 6.3, d = 9 + random() ** 0.8 * 95; drop(Math.cos(a) * d, Math.sin(a) * d, 0.12 + random() ** 5 * 1.7); }
  const seat = new THREE.Object3D(), fine = ([x, z, s]) => s / Math.hypot(x, z) > 0.035;
  // (fine shapes only for the blocks that look large from the way; the many small and far ones get by with few triangles)
  const kinds = [3, 8, 21].flatMap((k) => [[broken(k, phone ? 6 : 8), k, true], [broken(k, 3), k, false]]);
  kinds.forEach(([shape, , near], kind) => {
    const own = rubble.filter((b, i) => i % 3 === kind >> 1 && fine(b) === near), mesh = new THREE.InstancedMesh(shape, stone, own.length);
    own.forEach(([x, z, s], i) => {
      const flat = 0.5 + random() * 0.4;
      seat.position.set(x, lowest(x, z, s * 0.6) + s * flat * 0.18, z), seat.rotation.set((random() - 0.5) * 0.7, random() * 6.3, (random() - 0.5) * 0.7), seat.scale.set(s, s * flat, s * (0.7 + random() * 0.4)), seat.updateMatrix(), mesh.setMatrixAt(i, seat.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true, mesh.frustumCulled = false;
    scene.add(mesh);
  });

  // rock crystal, weathered out of the ground where hot water once ran: [x, z, size, lean]
  const glass = quartz(scene, [[-0.95, -5.7, 0.85, 0.18], [1.5, -7.4, 0.7, -0.3], [-7.5, -9.5, 1.25, 0.2], [7.4, -11, 1.05, -0.15], [4.6, 3.8, 0.7, 0.2], [-5.4, 5.6, 0.95, 0.3], [-15, -13.5, 1.9, 0.1], [17, -16, 1.6, -0.2]], height, stone, broken(34, 9), core);
  // low tough plants in tufts, all round
  const tufts = grass(scene, Array.from({ length: phone ? 900 : 1900 }, () => {
    let x, z;
    do { const a = random() * 6.2832, d = 2.4 + random() ** 1.4 * 48; (x = Math.cos(a) * d), (z = Math.sin(a) * d); } while (height(x, z) < 0.05 || noise(x / 5, z / 5) < 0.55);
    return [x, height(x, z) - 0.03, z, 0.09 + random() ** 2 * 0.26];
  }), { colour: 0x8a7a52, blades: 15, wide: 0.026, lean: 0.75, spread: 0.45, wind: 0.07, seed: 61 });
  return { glass, move: (now) => (tufts.uniforms.uTime.value = now) };
}
