// Far worlds to stand on: the great cliff of Miranda, the geysers of Triton, the ridge of Iapetus, Mimas before Saturn, the red snowman
// Arrokoth and the comet that Rosetta visited.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, materials, parts, crease } from "./kit.js";
import { airless } from "./belt.js";
import { tag } from "./extras.js";
import { giant, rings, swarm, light, SATURN_RINGS } from "./space.js";

// a body hanging in the sky, `degrees` across
const hang = (dir, degrees, far = 700) => ({ at: dir.clone().normalize().multiplyScalar(far), radius: far * Math.sin((degrees * Math.PI) / 360) });

// The face of Verona Rupes: pillars, ledges and broken blocks of dirty ice, hung in front of the steep ground so that it has real depth
const mirandaLip = (x) => -0.8 - 200 * smooth(x, 9, 62) + (noise(x / 13, 0) - 0.5) * 9 * smooth(Math.abs(x), 3, 12) + (noise(x / 2.4, 7) - 0.5) * 2.2 + (noise(x / 0.8, 3) - 0.5) * 0.7;
// Old ice as hard as rock: beds of different shades, cracks that run down the wall, blocks broken out of it and frost on the ledges.
// Worked out from the place in space, so no picture ever comes round again, at any distance.
function iceRock() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec3 vIce;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vIce = position;");
    shader.fragmentShader = `varying vec3 vIce;
      float iceH;
      float iHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float iNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(iHash(i), iHash(i + vec3(1,0,0)), f.x), mix(iHash(i + vec3(0,1,0)), iHash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(iHash(i + vec3(0,0,1)), iHash(i + vec3(1,0,1)), f.x), mix(iHash(i + vec3(0,1,1)), iHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float iFbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * iNoise(p); p = p * 2.13 + 7.7; a *= 0.5; } return v / 0.9375; }
      // how far apart two neighbouring cells are here: small at the joint between two broken blocks
      float iJoint(vec3 p) {
        vec3 i = floor(p), f = fract(p); float one = 8.0, two = 8.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z)), c = i + g;
          vec3 to = g + vec3(iHash(c), iHash(c + 19.1), iHash(c + 47.3)) - f;
          float d = dot(to, to);
          if (d < one) { two = one; one = d; } else if (d < two) two = d;
        }
        return sqrt(two) - sqrt(one);
      }
    ` + shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        {
          float px = length(fwidth(vIce));
          vec3 warp = vec3(iFbm(vIce * 0.07), iFbm(vIce * 0.07 + 13.0), iFbm(vIce * 0.07 + 29.0)) - 0.5;
          vec3 q = vIce + warp * 9.0;
          float bed = smoothstep(0.28, 0.72, iFbm(vec3(q.x * 0.008, q.y * 0.11, q.z * 0.008)));
          float shelf = smoothstep(0.42, 0.5, fract(q.y * 0.075 + iNoise(q * 0.03) * 1.6));
          float thin = iNoise(vec3(q.x * 0.05, q.y * 1.3, q.z * 0.05));
          float big = iJoint(q * vec3(0.13, 0.032, 0.13)); // tall slabs, as ice breaks off a face
          float crack = (1.0 - smoothstep(0.0, 0.05, big)) * smoothstep(0.62, 0.82, iNoise(q * 0.07 + 3.0));
          float lumps = iFbm(q * 0.42);
          float grain = mix(iFbm(vIce * 2.6), 0.5, smoothstep(0.12, 0.5, px));
          // from near: knobs, small broken joints and grain (each only where the eye can tell it apart)
          float near1 = 1.0 - smoothstep(0.25, 0.9, px), near2 = 1.0 - smoothstep(0.06, 0.24, px);
          float knobs = iFbm(vIce * 1.35 + warp * 3.0), small = iJoint((vIce + warp * 3.0) * vec3(0.75, 0.42, 0.75)), sand = iNoise(vIce * 6.5);
          float hair = (1.0 - smoothstep(0.0, 0.07, small)) * near1 * smoothstep(0.42, 0.7, iNoise(q * 0.23 + 17.0));
          iceH = knobs * 0.4 * near1 + min(small, 0.4) * 0.35 * near1 - hair * 0.05 + sand * 0.05 * near2 + bed * 0.5 + shelf * 0.6 + thin * 0.3 * (1.0 - smoothstep(0.2, 0.7, px)) + lumps * 0.9 + grain * 0.12 + min(big, 0.45) * 0.9 - crack * 0.2;
          vec3 dirty = vec3(0.3, 0.29, 0.29), ice = vec3(0.34, 0.40, 0.49), fresh = vec3(0.66, 0.76, 0.90);
          vec3 col = mix(dirty, ice, smoothstep(0.32, 0.66, bed + (lumps - 0.5) * 0.5));
          col = mix(col, fresh, smoothstep(0.62, 0.80, iFbm(q * vec3(0.09, 0.025, 0.09) + 41.0)) * 0.8);
          col *= 0.93 + thin * 0.1 + (grain - 0.5) * 0.14;
          col *= 1.0 + ((knobs - 0.5) * 0.14 - hair * 0.02) * near1 + (sand - 0.5) * 0.08 * near2;
          col = mix(col, fresh, smoothstep(0.68, 0.9, sand) * near2 * 0.15);
          col *= (1.0 - crack * 0.07) * (0.92 + shelf * 0.12);
          // frost lies on whatever is flat enough to hold it
          vec3 lie = normalize(cross(dFdx(vIce), dFdy(vIce)));
          col = mix(col, fresh * (0.85 + grain * 0.3), smoothstep(0.55, 0.9, abs(lie.y)) * 0.45);
          diffuseColor.rgb *= col * 0.92;
        }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.04, 0.055, 0.09);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx);
          float det = dot(dx, r1);
          vec3 slope = sign(det) * (dFdx(iceH) * r1 + dFdy(iceH) * r2);
          normal = normalize(abs(det) * normal - slope * 0.95);
        }`);
  };
  return material;
}

// Broken rock: the face falls apart into blocks, each standing out by its own measure and tipped its own way.
// (cells of irregular outline; returns how far the block at (u, v) stands out, 0 to about 1, and its tone)
const chance = (a, b) => {
  const k = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return k - Math.floor(k);
};
function blockAt(u, v) {
  const i = Math.floor(u), j = Math.floor(v), near = [];
  for (let x = i - 1; x <= i + 1; x++)
    for (let y = j - 1; y <= j + 1; y++) {
      const ax = u - x - 0.1 - chance(x, y) * 0.8, ay = v - y - 0.1 - chance(y + 7, x) * 0.8, mine = chance(x + 13, y + 5);
      near.push([Math.hypot(ax, ay), mine + ax * (chance(y + 3, x + 29) - 0.5) * 0.9 + ay * (mine - 0.5) * 0.7, mine]);
    }
  near.sort((p, q) => p[0] - q[0]);
  // near the joint between two blocks the one leads over into the other: a slanting broken face, not a ruled step
  const [[da, a, tone], [db, b]] = near, own = 0.5 + 0.5 * smooth(db - da, 0, 0.3);
  return [a * own + b * (1 - own), tone];
}
// a lump with flat broken faces and sharp edges: a ball cut off by planes lying any way
function broken_(seed, cuts = 16) {
  const geometry = new THREE.IcosahedronGeometry(1, 4), at = geometry.attributes.position, v = new THREE.Vector3(), random = rand(seed);
  const planes = Array.from({ length: cuts }, () => [new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.52 + random() * 0.36]);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize().multiplyScalar(1 + (noise(v.x * 3 + seed, v.y * 3 + v.z * 2) - 0.5) * 0.18);
    for (const [n, far] of planes) {
      const over = v.dot(n) - far;
      if (over > 0) v.addScaledVector(n, -over);
    }
    at.setXYZ(i, v.x * 1.25, v.y * 1.25, v.z * 1.25);
  }
  geometry.computeVertexNormals();
  return crease(geometry, 0.5);
}

function cliff(ctx) {
  const { scene, height, phone } = ctx, wide = phone ? 340 : 600, deep = phone ? 180 : 300;
  const sheet = new THREE.PlaneGeometry(1, 1, wide, deep), at = sheet.attributes.position, colours = new Float32Array(at.count * 3);
  // how far out the steep ground has already gone at a given depth (the inverse of its smooth fall)
  const out = (k) => 0.5 - Math.sin(Math.asin(1 - 2 * k) / 3);
  // the edge, measured along its own length: so the pillars stay as broad where the wall runs out to the side
  const path = [[-75, 0]];
  for (let x = -74.5, s = 0; x <= 115; x += 0.5) path.push([x, (s += Math.hypot(0.5, mirandaLip(x) - mirandaLip(x - 0.5)))]);
  const long = path[path.length - 1][1];
  const where = (s) => {
    let low = 0, high = path.length - 1;
    while (high - low > 1) path[(low + high) >> 1][1] < s ? (low = (low + high) >> 1) : (high = (low + high) >> 1);
    return path[low][0] + ((s - path[low][1]) / (path[high][1] - path[low][1])) * 0.5;
  };
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + 0.5, t = 0.5 - at.getY(i), s = u * long, x = where(s), d = t * t * 90 + t * 135;
    const top = height(x, mirandaLip(x) + 0.5);
    // (which way is out, away from the rock: broad, so that the face does not fold over itself at the small kinks of the edge)
    const slope = (mirandaLip(x + 3) - mirandaLip(x - 3)) / 6, len = Math.hypot(slope, 1), nx = slope / len, nz = -1 / len;
    const ledge = Math.floor(d / 17 + noise(s / 31, 3) * 1.6), inLedge = (d / 17 + noise(s / 31, 3) * 1.6) % 1;
    const pillar = Math.abs(noise(s / 7.5 + ledge * 0.6, d / 90) - 0.5) * 2;
    const grow = smooth(d, 0.5, 45) * 0.55 + smooth(d, 0.3, 6) * 0.12;
    // (the outlines are bent a little, so that no block has straight ruled sides)
    const bend = noise(s / 6, d / 6) - 0.5, bend2 = noise(s / 6 + 40, d / 6) - 0.5;
    const rib = smooth(Math.abs(noise(s / 27 + bend * 0.4, d / 140) - 0.5) * 2, 0.02, 0.55);
    const [big, tone] = blockAt(s / 13 + bend * 0.7, d / 9 + bend2 * 0.7), [small, tone2] = blockAt(s / 4.2 + bend2, d / 2.8 + bend);
    const jut = smooth(d, 0, 3) + grow * (pillar * 2.4 + noise(s / 2.6, d / 6 + ledge) * 0.8 + noise(s / 0.9, d / 1.4) * 0.35 + (1 - smooth(inLedge, 0, 1)) * smooth(inLedge, 0, 0.18) * 1.6 + noise(s / 23, d / 40) * 7 + big * 7.5 + small * 2.2 + rib * 17);
    const off = (9 * out(Math.min(0.999, d / 230))) / len + jut;
    at.setXYZ(i, x + nx * off, top - d - 0.05, mirandaLip(x) + nz * off);
    // what stands out catches the light, the gullies and joints stay dark, and far below the wall is lost in shadow
    const deep_ = (0.34 + rib * 0.9) * (0.72 + big * 0.42 + small * 0.14) * (1 - smooth(d, 12, 110) * 0.62);
    const k = (0.66 + noise(s / 38, d / 61) * 0.22 + (tone - 0.5) * 0.2 + (tone2 - 0.5) * 0.1 + 0.14 * (1 - smooth(inLedge, 0.04, 0.3)) - 0.1 * smooth(inLedge, 0.66, 0.96)) * deep_ * (1 - smooth(d, 120, 225) * 0.7);
    colours.set([k * 0.96, k, k * 1.08], i * 3);
  }
  sheet.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const face = sheet.toNonIndexed();
  const wall = new THREE.Mesh(crease(face, 0.6), iceRock());
  scene.add(wall);
  // broken blocks of ice along the very edge
  const random = rand(217), lump = broken_(219);
  const blocks = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color: 0xa4abb8, roughness: 0.68 }), phone ? 150 : 280), o = new THREE.Object3D();
  for (let i = 0; i < blocks.count; i++) {
    const x = -34 + random() * 50, size = 0.05 + random() ** 4 * 0.3, z = mirandaLip(x) + 0.2 + random() ** 2 * 2.6;
    o.position.set(x, height(x, z) + size * 0.15, z);
    o.rotation.set(random() * 6, random() * 6, random() * 6);
    o.scale.set(size, size * 0.7, size * 0.9);
    o.updateMatrix();
    blocks.setMatrixAt(i, o.matrix);
  }
  blocks.castShadow = blocks.receiveShadow = true;
  scene.add(blocks);
}

// a whole moon as a model, floating beside us: shape(direction) gives the radius there and the colour
function globe(scene, radius, at, shape, cut = 0) {
  const ball = new THREE.SphereGeometry(1, 220, 150, cut, Math.PI * 2 - cut), p = ball.attributes.position;
  const colours = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const [r, red, green, blue] = shape(v);
    p.setXYZ(i, v.x * r * radius, v.y * r * radius, v.z * r * radius);
    colours.set([red, green, blue], i * 3);
  }
  ball.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  ball.computeVertexNormals();
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: 0x14161c, side: THREE.DoubleSide, fog: false });
  const group = new THREE.Group(), mesh = new THREE.Mesh(ball, skin);
  group.add(mesh);
  group.position.copy(at);
  scene.add(group);
  return group;
}
const grain = (v, f, k = 0) => noise(v.x * f + k + v.z * f * 0.6, v.y * f + v.z * f * 0.8 - k);
// round hollows with a raised rim: [direction, size, depth]
function pocked(v, pits) {
  let r = 0;
  for (const [c, s, deep] of pits) {
    const d = v.distanceTo(c) / s;
    if (d < 1.5) r += (d < 1 ? (d * d - 1) * deep : 0) + deep * 0.35 * Math.exp(-(((d - 1) / 0.2) ** 2));
  }
  return r;
}
const pitted = (seed, count, size = 0.2) => {
  const random = rand(seed);
  return Array.from({ length: count }, () => {
    const s = 0.03 + random() ** 3 * size;
    return [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), s, s * 0.14];
  });
};

// While the edge is explained we float out over the drop and turn round to the wall; a block of ice goes over with us and falls
// as slowly as it would there (0.079 m/s²). Called each frame after the eye was set, so it only has to lead the eye away from there.
function overTheEdge({ scene, camera, height, phone }) {
  const block = new THREE.Mesh(broken_(231, 14), new THREE.MeshStandardMaterial({ color: 0xc4ccd8, roughness: 0.55, emissive: 0x161c26 }));
  block.scale.y = 0.75;
  const n = phone ? 260 : 520, random = rand(231), dust = new Float32Array(n * 3);
  const seeds = Array.from({ length: n }, () => [random() - 0.5, random() - 0.5, random() - 0.5, random()]);
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const crumbs = new THREE.Points(cloud, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
  block.visible = crumbs.visible = false;
  crumbs.frustumCulled = false;
  scene.add(block, crumbs);
  const from = new THREE.Vector3(-7.5, 0, mirandaLip(-7.5) - 0.6);
  from.y = height(from.x, mirandaLip(-7.5) + 0.6) + 0.6;
  const near = new THREE.Vector3(-22, -1, -28), far = new THREE.Vector3(-80, -30, -120), wall = new THREE.Vector3(20, -26, -24);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), before = new THREE.Quaternion(), after = new THREE.Quaternion();
  let w = 0, time = 0;
  return (dt, index) => {
    const here = index === 0;
    if (here && w === 0) time = 0;
    w = Math.max(0, Math.min(1, w + (here ? dt / 4.5 : -dt / 2)));
    block.visible = crumbs.visible = w > 0;
    if (!w) return;
    time += dt;
    // (a first push sends it over, then the weak pull takes over)
    block.position.set(from.x - time * 0.08, from.y - 0.5 * 0.079 * time * time, from.z - Math.min(time, 30) * 0.55);
    block.rotation.set(time * 0.32, time * 0.21, time * 0.4);
    seeds.forEach(([x, y, z, k], i) => {
      const old = Math.max(0, time - k * 9), born = time - old;
      dust.set([from.x + x * 1.6 + x * old * 0.3, from.y - 0.5 * 0.079 * born * born - 0.5 * 0.079 * old * old + y * 1.2, from.z - Math.min(born, 30) * 0.55 + z * (1.4 + old * 0.35)], i * 3);
    });
    cloud.attributes.position.needsUpdate = true;
    const on = w * w * (3 - 2 * w), go = THREE.MathUtils.smoothstep(time, 6, 20);
    camera.getWorldPosition(eye);
    before.copy(camera.quaternion);
    eye.lerp(look.copy(near).lerp(far, go), on);
    camera.parent.worldToLocal(camera.position.copy(eye));
    camera.lookAt(look.copy(block.position).lerp(wall, THREE.MathUtils.smoothstep(time, 5, 16)));
    after.copy(camera.quaternion);
    camera.quaternion.slerpQuaternions(before, after, on);
  };
}

export const miranda = {
  place: { de: "Verona Rupes", en: "Verona Rupes" },
  id: "miranda", linger: [23], gravity: 0.079, simGravity: 0.079, push: 1.1, speed: 2, reach: 40, edge: 0.6, pitch: -0.14, look: V(30, -30, -90),
  spots: [[-6, 1.6, 2.4], [-12, 3, 3], [11, 3, 3], [-8, 7, 3]],
  // we stand at the top; to the right the wall runs far out, so that its face is seen from the side
  height: heightOf({ seed: 211, rough: 0.55, bumps: 160, radius: 235800, shape: (x, z, h) => {
    const lip = mirandaLip(x); // the same edge as the face hung in front of it, or the two gape apart
    const fall = smooth(lip - z, 0, 9);
    const steps = fall * 230;
    // behind us the ground is ploughed into the long parallel ridges of one of Miranda's patched regions
    const grooves = smooth(z - 9, 0, 14) * Math.abs(Math.sin((x * 0.6 + z * 0.8) * 0.33 + noise(x / 20, z / 20) * 2)) ** 3 * 3.2;
    return h - steps + grooves;
  } }),
  shots: [{ x: 0, z: 3.4, yaw: -0.42, pitch: -0.14 }, { x: 2, z: 1.6, yaw: -0.72, pitch: -0.22 }, { x: 0, z: 3, yaw: -0.29, pitch: 0.14 }, { x: -5, z: 9, yaw: 0.45, pitch: -0.2 }],
  text: {
    de: { title: "Miranda: die höchste Klippe", landing: "Landung auf dem Uranusmond, an der Kante von Verona Rupes.", note: "Vom Rand aus verliert sich die Wand im Schatten.", jumped: "Etwa 40 m hoch und über eine halbe Minute in der Luft. Nicht über die Kante!",
      spots: [["Die Kante", "Vielleicht 20 km geht es hier hinab: die höchste bekannte Klippe im Sonnensystem. Genau vermessen ist sie nicht. Zehn Grand Canyons übereinander wären kaum höher, und der Mond selbst misst nur 470 km."], ["Uranus", "Er ist von hier 22° breit, so groß wie eine ausgestreckte Hand."], ["Zusammengewürfelt", "Alte Krater liegen direkt neben jungen Furchen, wie aus Stücken zusammengesetzt."], ["Warum so zerrissen?", "Miranda ist nur rund 470 km groß. Wohl hat der Zug des Uranus ihr Inneres einst aufgeheizt und die Kruste umgepflügt."]] },
    en: { title: "Miranda: the tallest cliff", landing: "Landing on the moon of Uranus, at the edge of Verona Rupes.", note: "From the rim the wall is lost in shadow.", jumped: "About 40 m high and over half a minute in the air. Not over the edge!",
      spots: [["The edge", "Perhaps 20 km straight down: the tallest cliff known in the Solar System. It is not precisely measured. Ten Grand Canyons stacked would hardly be taller, and the moon itself is only 470 km across."], ["Uranus", "From here it is 22° wide, as large as an outstretched hand."], ["Patched together", "Old craters lie right beside young grooves, as if pieced together."], ["Why so torn?", "Miranda is only about 470 km across. The pull of Uranus probably once warmed her inside and churned the crust."]] },
  },
  build(ctx) {
    const sun = V(-0.75, 0.42, -0.35);
    const a = airless(ctx, { sun, sunSize: 0.12, light: 3.4, fill: 0.55, maps: { base: [162, 164, 170], spread: 30, stones: 1900, pits: 140, regolith: 1100, seed: 213 }, rocks: 0x9a9ea8,
      // (the wall below: broad soft patches of brighter and darker ice; hard bands there came out as stripes)
      tint: (x, z, y) => { if (y >= -8) return [1, 1, 1]; const k = 0.78 + noise(x / 38 + z / 53, y / 61) * 0.36; return [k, k * 1.015, k * 1.05]; } });
    const { scene, lang } = ctx;
    const spot = hang(V(0.27, 0.26, -0.92), 22.5);
    const uranus = giant(spot.radius, { colours: ["#a8d4d8", "#bfe6e6", "#9fd0d8", "#8cc4d0", "#a2d4da", "#88bccc"], turb: 0.02, sun: sun.clone().normalize(), rim: 0x60a8c0 });
    uranus.position.copy(spot.at);
    const hoop = rings(spot.radius * 1.6, spot.radius * 2.0, [[0, 0.1, "#707880", 0.4], [0.45, 0.5, "#8a9098", 0.55], [0.92, 1, "#aab0b8", 0.8]]);
    hoop.position.copy(spot.at);
    hoop.rotation.set(1.05, 0, 0.35);
    scene.add(uranus, hoop);
    cliff(ctx);
    tag(scene, lang === "de" ? "Bis zu 20 km in die Tiefe" : "Up to 20 km down", V(30, -16, -82), 4);
    a.done();
    return { bloom: [0.6, 0.55, 0.75], telling: overTheEdge(ctx) };
  },
};

// a geyser of Triton as Voyager 2 saw it: a narrow dark column straight up, its head carried off by the thin wind into a long flat tail.
// A tube bent along that way, painted with drifting noise and thin at its edges
function plume(scene, tall, long, k, phone) {
  const uniforms = { uTime: { value: k * 9 }, uTall: { value: tall }, uLong: { value: long } };
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, phone ? 24 : 40, phone ? 90 : 160, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime, uTall, uLong; varying vec3 vRound, vNormalW, vEye; varying float vAlong, vTail;
      vec3 way(float s) {
        float rise = min(s / 0.42, 1.0), tail = max(0.0, s - 0.3) / 0.7;
        return vec3(uLong * tail * tail * 0.6 + uLong * tail * 0.4,
          uTall * sin(rise * 1.5708) - uTall * 0.14 * tail * tail + sin(tail * 9.0 - uTime * 0.25) * uTall * 0.025 * tail, 0.0);
      }
      void main() {
        float s = position.y, tail = max(0.0, s - 0.3) / 0.7;
        vec3 centre = way(s), along = normalize(way(s + 0.004) - way(s - 0.004)), side = normalize(cross(along, vec3(0.0, 0.0, 1.0)));
        vec3 out_ = side * position.x + vec3(0.0, 0.0, position.z);
        float a = atan(position.x, position.z), ragged = sin(s * 61.0 - uTime * 2.3 + a * 2.0) * 0.55 + sin(s * 143.0 - uTime * 3.7 - a * 3.0) * 0.45;
        float r = uTall * (0.022 + 0.03 * s + 0.2 * tail) * (1.0 + ragged * (0.22 + 0.35 * tail));
        vec4 world = modelMatrix * vec4(centre + out_ * r, 1.0);
        vAlong = s; vTail = tail; vRound = vec3(position.x, s, position.z);
        vNormalW = normalize(out_); vEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform float uTime; varying vec3 vRound, vNormalW, vEye; varying float vAlong, vTail;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        vec3 q = vec3(vRound.x * 2.6, vRound.z * 2.6, vAlong * 60.0 - uTime * 1.6);
        float dust = noise(q) * 0.55 + noise(q * 2.2) * 0.3 + noise(q * 4.9) * 0.15;
        float thick = pow(abs(dot(normalize(vEye), vNormalW)), 2.6);
        float alpha = thick * smoothstep(0.3, 0.68, dust + 0.16 * (1.0 - vTail)) * smoothstep(0.0, 0.015, vAlong) * (1.0 - smoothstep(0.38, 1.0, vAlong)) * mix(1.0, 0.55, vTail);
        gl_FragColor = vec4(mix(vec3(0.075, 0.055, 0.07), vec3(0.30, 0.24, 0.27), dust), alpha);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, move: (now) => (uniforms.uTime.value = now + k * 9) };
}

export const triton = {
  place: { de: "Südpolkappe", en: "South polar cap" },
  id: "triton", gravity: 0.779, speed: 2.1, reach: 42, pitch: 0.12, look: V(0, 16, -90),
  spots: [[0, -7, 3], [-12, -14, 4], [12, -13, 4], [-8, 7, 3]],
  height: heightOf({ seed: 221, rough: 0.5, bumps: 90, radius: 1353400, shape: (x, z, h) => {
    // the "cantaloupe skin": closely packed shallow dimples
    const a = x / 9 + noise(x / 23, z / 23) * 2, b = z / 9 + noise(z / 19, x / 19) * 2;
    return h + (Math.abs(Math.sin(a) * Math.sin(b)) - 0.45) * 1.7 * smooth(Math.hypot(x, z - 4), 4, 14);
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.12 }, { x: 0, z: 2, yaw: 0.2, pitch: 0.26 }, { x: 0, z: 6, yaw: 0.15, pitch: -0.22 }, { x: 0, z: 4, yaw: -0.39, pitch: 0.3 }],
  text: {
    de: { title: "Triton: Geysire aus Stickstoff", landing: "Landung auf dem größten Neptunmond, einem der kältesten bekannten Orte im Sonnensystem.", note: "Etwa −235 °C, und trotzdem rührt sich hier noch etwas.", jumped: "Etwa 6 m hoch.",
      spots: [["Geysire", "Voyager 2 sah 1989 dunkle Säulen, etwa 8 km hoch, die der dünne Wind über 100 km weit trug."], ["Melonenschale", "Der Boden ist voller flacher Dellen. Man nennt das „Cantaloupe-Gelände“."], ["Ein Fremder", "Triton umkreist Neptun verkehrt herum. Er wurde wohl eingefangen und stammt aus dem Kuipergürtel."], ["Dem Ende entgegen", "Triton kommt Neptun langsam näher. In einigen Milliarden Jahren wird er wohl zerrissen und zu einem Ring."]] },
    en: { title: "Triton: geysers of nitrogen", landing: "Landing on the largest moon of Neptune, one of the coldest places known in the Solar System.", note: "About −235 °C, and still something stirs here.", jumped: "About 6 m high.",
      spots: [["Geysers", "In 1989 Voyager 2 saw dark columns about 8 km high that a thin wind carried over 100 km."], ["Cantaloupe skin", "The ground is full of shallow dimples, called cantaloupe terrain."], ["A stranger", "Triton circles Neptune backwards. It was probably captured from the Kuiper belt."], ["Heading for an end", "Triton is slowly coming closer to Neptune. In a few billion years it will probably be torn apart into a ring."]] },
  },
  build(ctx) {
    const sun = V(-0.7, 0.32, -0.62);
    const a = airless(ctx, { sun, sunSize: 0.1, light: 3, fill: 0.7, maps: { base: [176, 160, 156], spread: 30, stones: 500, pits: 200, cracks: 45, seed: 223 }, rocks: 0xa89a98,
      tint: (x, z) => { const p = noise(x / 17, z / 17); return [1.12, 0.94 + p * 0.14, 0.9 + p * 0.22]; } });
    const { scene, height, phone, lang } = ctx;
    const spot = hang(V(0.35, 0.42, -0.84), 8);
    const neptune = giant(spot.radius, { colours: ["#94c2d4", "#aad6e0", "#98cad8", "#b0dae2", "#8cbed0", "#9ccedc"], turb: 0.05, sun: sun.clone().normalize(), rim: 0x68b0d4, spot: [0.1, -0.35, 1, 0.26], spotColour: 0x4a7a98 });
    neptune.position.copy(spot.at);
    scene.add(neptune);
    const vents = [[-24, -62, 46, 120], [20, -110, 60, 150], [-60, -150, 56, 130], [34, -84, 38, 100], [-46, -82, 34, 90], [2, -196, 58, 140], [72, -168, 46, 110], [-34, 46, 44, 100], [30, 66, 52, 130], [-4, 118, 60, 150], [62, 24, 40, 90], [-70, -30, 42, 100]].map(([x, z, tall, long], k) => {
      const column = plume(scene, tall, long, k, phone);
      column.mesh.position.set(x, height(x, z) - 0.4, z);
      return column;
    });
    tag(scene, lang === "de" ? "8 km hohe Fontäne" : "A plume 8 km high", V(-24, 50, -62), 3.4);
    a.done();
    return { update: (dt, now) => vents.forEach((v) => v.move(now)) };
  },
};

// ribs running down the flanks of the ridge, winding a little
const iapetusRib = (x, z) => 1 - Math.abs(noise(x / 15 + noise(z / 34, x / 34) * 2.2, z / 62) * 2 - 1);

export const iapetus = {
  id: "iapetus", gravity: 0.223, speed: 2, reach: 44, pitch: 0.1, look: V(0, 20, -240),
  spots: [[0, -7, 3], [-11, -12, 4], [11, -12, 4], [-8, 7, 3]],
  // the ridge runs across the whole view, peak behind peak
  height: heightOf({ seed: 231, rough: 0.6, bumps: 280, hills: 6, radius: 734500, shape: (x, z, h) => {
    const d = Math.abs(z + 270 + Math.sin(x / 90) * 22), body = Math.max(0, 1 - d / 120);
    const carved = body > 0 ? (iapetusRib(x, z) ** 2 - 0.45) * 17 * body * (1 - body * 0.45) + (noise(x / 4.5 + noise(x / 11, z / 11) * 2, z / 13) - 0.5) * 5 * smooth(body, 0, 0.3) : 0;
    return h + body ** 1.6 * (62 + noise(x / 46, 3) * 46 + noise(x / 13, 7) * 12) + carved + (d < 120 ? (noise(x / 9, z / 9) - 0.5) * 7 * body : 0) + (x * x + z * z) / (2 * 734500) * body;
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.1 }, { x: 0, z: 0, yaw: 0.2, pitch: 0.08 }, { x: 0, z: 6, yaw: -0.05, pitch: -0.2 }, { x: 0, z: 4, yaw: 0.14, pitch: 0.3, fov: 44 }],
  text: {
    de: { title: "Iapetus: der Mond mit Naht", landing: "Landung auf dem Saturnmond mit dem rätselhaften Gebirge am Äquator.", note: "Der Grat läuft rund 1.300 km weit und ist stellenweise bis zu 20 km hoch.", jumped: "Etwa 20 m hoch.",
      spots: [["Die Naht", "Ein Gebirge genau auf dem Äquator. Wie es entstand, weiß niemand sicher."], ["Zwei Gesichter", "Eine Hälfte ist schwarz wie Kohle, die andere hell wie Schnee."], ["Saturn von oben", "Iapetus kreist schräg und weit draußen. Nur von hier sieht man die Ringe so schön aufgeklappt."], ["Entdeckt 1671", "Giovanni Cassini fand diesen Mond und wunderte sich: Er war nur auf einer Seite seiner Bahn gut zu sehen. Der Grund sind die zwei Gesichter."]] },
    en: { title: "Iapetus: the moon with a seam", landing: "Landing on the moon of Saturn with the puzzling mountains along its equator.", note: "The ridge runs for about 1,300 km and reaches up to 20 km in places.", jumped: "About 20 m high.",
      spots: [["The seam", "Mountains exactly on the equator. No one knows for sure how they formed."], ["Two faces", "One half is as black as coal, the other as bright as snow."], ["Saturn from above", "Iapetus orbits tilted and far out. Only from here are the rings seen so nicely open."], ["Found in 1671", "Giovanni Cassini found this moon and was puzzled: he could see it well on only one side of its orbit. The two faces are the reason."]] },
  },
  build(ctx) {
    const sun = V(0.72, 0.4, -0.42);
    const a = airless(ctx, { sun, sunSize: 0.12, light: 3.4, fill: 0.6, maps: { base: [146, 136, 124], spread: 36, stones: 800, pits: 320, regolith: 800, seed: 233 }, rocks: 0x8a8074,
      tint: (x, z, y) => {
        const side = smooth(x + (noise(x / 14, z / 14) - 0.5) * 46, -12, 14), high = smooth(y, 8, 45);
        // on the ridge: dark in the gullies, fresh bright rock on the ribs and crests, thin layers across
        const k = 1 + high * ((iapetusRib(x, z) - 0.62) * 0.9 + (noise(x / 40, y / 4) - 0.5) * 0.5 + smooth(noise(x / 6, z / 9 + y / 7), 0.62, 0.8) * 0.7);
        return [(0.3 + side * 1.1) * k, (0.24 + side * 1.2) * k, (0.2 + side * 1.32) * k];
      } });
    const { scene, lang } = ctx;
    // broken rock lying on the flanks, so that their size can be read
    const boulder = new THREE.IcosahedronGeometry(1, 1), bp = boulder.attributes.position, bv = new THREE.Vector3();
    for (let i = 0; i < bp.count; i++) {
      bv.fromBufferAttribute(bp, i);
      bv.multiplyScalar(0.6 + noise(bv.x * 2.4 + bv.z, bv.y * 2.4) * 0.8);
      bp.setXYZ(i, bv.x, bv.y, bv.z);
    }
    const rubble = new THREE.InstancedMesh(boulder, new THREE.MeshStandardMaterial({ color: 0x9a8e80, roughness: 0.92, flatShading: true }), ctx.phone ? 900 : 2200);
    const strew = rand(236), lie = new THREE.Object3D(), shade = new THREE.Color();
    for (let i = 0; i < rubble.count; i++) {
      const x = (strew() - 0.5) * 460, z = -270 - Math.sin(x / 90) * 22 + 12 + strew() ** 0.8 * 100, size = 0.35 + strew() ** 4 * 3.6;
      lie.position.set(x, ctx.height(x, z) + size * 0.15, z);
      lie.scale.set(size, size * 0.65, size * 0.85);
      lie.rotation.set(strew() * 6, strew() * 6, strew() * 6);
      lie.updateMatrix();
      rubble.setMatrixAt(i, lie.matrix);
      const side = smooth(x, -12, 14), k = 0.6 + strew() * 0.5;
      rubble.setColorAt(i, shade.setRGB((0.3 + side * 0.9) * k, (0.24 + side * 0.96) * k, (0.2 + side * 1.04) * k));
    }
    rubble.receiveShadow = true;
    scene.add(rubble);
    // 1.9 degrees across as it really is, with its rings; we look through a field glass for it: three times larger, and say so
    const spot = hang(V(-0.13, 0.4, -0.91), 5.7);
    const saturn = giant(spot.radius, { colours: ["#b0a080", "#e0cca0", "#c8ac80", "#ead8ae", "#d0b488", "#a89878"], turb: 0.03, sun: sun.clone().normalize(), ring: [1.24, 2.27], rim: 0x807050 });
    const hoop = rings(spot.radius * 1.24, spot.radius * 2.27, SATURN_RINGS);
    const whole = new THREE.Group();
    whole.add(saturn, hoop);
    whole.position.copy(spot.at);
    whole.rotation.set(0.42, 0, -0.2);
    scene.add(whole);
    tag(scene, lang === "de" ? "Saturn (hier dreimal vergrößert)" : "Saturn (shown three times larger)", spot.at.clone().multiplyScalar(0.09).add(V(0, -3.6, 0)), 1.5);
    tag(scene, lang === "de" ? "Äquatorgebirge, bis zu 20 km" : "Equator ridge, up to 20 km", V(14, 46, -190), 7);
    const pits = pitted(235, 150, 0.3);
    const walnut = globe(scene, 3.6, V(8.5, 11.5, -30), (v) => {
      const ridge = Math.exp(-((v.y / 0.055) ** 2)) * (0.6 + grain(v, 9, 3) * 0.8);
      const dark = smooth(v.x + (grain(v, 3, 7) - 0.5) * 0.7, -0.15, 0.15), tone = (0.11 + (1 - dark) * 0.72) * (0.8 + grain(v, 14) * 0.4);
      return [(1 + ridge * 0.085 + pocked(v, pits) * 0.5) * (1 - Math.abs(v.y) * 0.035), tone * (1 + dark * 0.35), tone, tone * (1 - dark * 0.25)];
    });
    walnut.rotation.z = 0.12;
    tag(scene, lang === "de" ? "Der ganze Mond: wie eine Walnuss" : "The whole moon: like a walnut", V(8.5, 16.4, -30), 1.1);
    a.done();
    return { bloom: [0.6, 0.55, 0.75], update: (dt, now) => (walnut.rotation.y = now * 0.22) };
  },
};

export const mimas = {
  id: "mimas", gravity: 0.064, simGravity: 0.064, push: 1, speed: 2, reach: 44, pitch: 0.22, look: V(0, 25, -90),
  spots: [[0, -7, 3], [-11, -12, 4], [11, -12, 4], [-8, 7, 3]],
  // inside the huge crater Herschel: its central mountain ahead at the side, the wall all round in the distance
  height: heightOf({ seed: 241, rough: 0.6, bumps: 320, hills: 34, radius: 198200, shape: (x, z, h) => {
    const d = Math.hypot(x - 95, z + 190), up = Math.max(0, 1 - d / 95);
    return h + up ** 1.5 * 52 * (1 + (noise(x / 12, z / 12) - 0.5) * 0.4) + (x * x + z * z) / (2 * 198200) * up;
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.22 }, { x: 0, z: 4, yaw: 0.05, pitch: 0.36 }, { x: 0, z: 2, yaw: -0.46, pitch: 0.12 }, { x: -6, z: 0, yaw: -0.2, pitch: 0.06 }],
  text: {
    de: { title: "Mimas: unter dem Riesen", landing: "Landung im Krater Herschel auf dem „Todesstern-Mond“, direkt vor dem Saturn.", note: "Saturn ist von hier 37° breit. Die Ringe sieht man fast genau von der Kante.", jumped: "Etwa 50 m hoch und fast eine Minute in der Luft.",
      spots: [["Saturn", "Er ist rund 70-mal so breit wie bei uns der Mond. Die Ringe sind nur ein Strich, weil Mimas fast in ihrer Ebene kreist."], ["Herschel", "Der Krater ist 130 km breit, ein Drittel des ganzen Mondes. Ein noch härterer Einschlag hätte Mimas zerlegt."], ["Verstecktes Meer?", "Messungen von Cassini deuten seit 2024 auf einen jungen Ozean unter dem Eis. Bewiesen ist er nicht."], ["Der Zentralberg", "Mitten in Herschel ragt ein Berg rund 6 km hoch auf. Er stieg beim Einschlag empor."]] },
    en: { title: "Mimas: under the giant", landing: "Landing in Herschel crater on the “Death Star moon”, right before Saturn.", note: "From here Saturn is 37° wide. The rings are seen almost exactly edge-on.", jumped: "About 50 m high and nearly a minute in the air.",
      spots: [["Saturn", "About 70 times as wide as our Moon at home. The rings are only a line, because Mimas orbits almost in their plane."], ["Herschel", "The crater is 130 km wide, a third of the whole moon. A harder hit would have broken Mimas apart."], ["A hidden sea?", "Since 2024 Cassini data point to a young ocean under the ice. It is not proven."], ["The central peak", "In the middle of Herschel a mountain rises about 6 km. It welled up in the impact."]] },
  },
  build(ctx) {
    const sun = V(-0.82, 0.3, 0.3);
    const a = airless(ctx, { sun, sunSize: 0.12, light: 3.2, fill: 0.55, maps: { base: [152, 152, 156], spread: 36, stones: 800, pits: 360, regolith: 900, seed: 243 }, rocks: 0x8e9098 });
    const { scene, lang } = ctx;
    const spot = hang(V(-0.06, 0.46, -0.89), 37, 800);
    const saturn = giant(spot.radius, { colours: ["#a89878", "#dcc89c", "#bea078", "#eedcb2", "#c8a878", "#e6d0a2", "#a89070"], turb: 0.035, sun: sun.clone().normalize(), ring: [1.24, 2.27], rim: 0x907858 });
    const hoop = rings(spot.radius * 1.24, spot.radius * 2.27, SATURN_RINGS);
    const whole = new THREE.Group();
    whole.add(saturn, hoop);
    whole.position.copy(spot.at);
    // edge-on: the eye stands 0.2° above the plane of the rings (Mimas is never more than 1.6° from it), so they are a fine line
    whole.rotation.set(0.4726, 0, -0.14);
    scene.add(whole);
    tag(scene, lang === "de" ? "Zentralberg von Herschel" : "Central peak of Herschel", V(72, 34, -176), 5);
    a.done();
    return { bloom: [0.55, 0.5, 0.78], update: (dt) => (saturn.material.uniforms.uTime.value += dt) };
  },
};

// Wenu, the larger half of Arrokoth: a flattened body pieced together out of a dozen great mounds with darker seams between them
function mounded(radius, detail) {
  const random = rand(255), shape = new THREE.IcosahedronGeometry(1, detail), at = shape.attributes.position;
  const colours = new Float32Array(at.count * 3), v = new THREE.Vector3(), base = new THREE.Color(0xb06a52);
  const unit = () => V(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
  const mounds = [[V(0, -0.1, 1).normalize(), 0.72, 1], ...Array.from({ length: 17 }, () => [unit(), 0.45 + random() * 0.4, 0.7 + random() * 0.6])];
  const pits = pitted(259, 90, 0.22);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize();
    let high = 0, next = 0, shade = 0;
    mounds.forEach(([c, size, tall], k) => {
      const d = v.distanceTo(c) / size, h = d < 1 ? Math.sqrt(1 - d * d) * tall * size : 0;
      if (h > high) (next = high), (high = h), (shade = (k % 5) * 0.06);
      else if (h > next) next = h;
    });
    const seam = 1 - smooth(high - next, 0, 0.09);
    const r = 0.86 + high * 0.27 + (grain(v, 8) - 0.5) * 0.05 + (grain(v, 24, 5) - 0.5) * 0.02 + (grain(v, 70, 9) - 0.5) * 0.008 + pocked(v, pits) * 0.7;
    const patchy = 1 + (smooth(grain(v, 5, 11), 0.55, 0.75) * 0.4 - smooth(grain(v, 7, 4), 0.55, 0.78) * 0.3) + (grain(v, 38, 6) - 0.5) * 0.45 + smooth(grain(v, 62, 8), 0.7, 0.86) * 0.35;
    const tone = (0.74 + shade + grain(v, 17, 2) * 0.3) * (1 - seam * 0.32) * patchy * (1 + Math.min(0, pocked(v, pits)) * 9);
    at.setXYZ(i, v.x * r * radius * 1.15, v.y * r * radius * 0.92, v.z * r * radius * 0.55);
    const light = smooth(grain(v, 3.2, 21), 0.52, 0.66);
    colours.set([base.r * tone * (1 + light * 0.28), base.g * tone * (1 + light * 0.5), base.b * tone * (1 + light * 0.55)], i * 3);
  }
  crease(shape, 0.6);
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02 }));
}

export const arrokoth = {
  place: { de: "Weeyo, die kleine Hälfte", en: "Weeyo, the smaller half" },
  id: "arrokoth", gravity: 0.001, simGravity: 0.04, push: 0.6, speed: 1.5, reach: 40, pitch: 0.2, look: V(0, 30, -120),
  spots: [[0, -6, 3], [-10, -9, 3.5], [10, -10, 3.5]],
  exposure: 1.15,
  height: heightOf({ seed: 251, rough: 0.7, bumps: 120, radius: 7500, craters: [[18, -35, 9, 1.4]] }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.2 }, { x: 0, z: 4, yaw: 0, pitch: 0.3 }, { x: -8, z: 0, yaw: -0.15, pitch: 0.5 }, { x: 6, z: 4, yaw: 0.25, pitch: 0.12 }],
  text: {
    de: { title: "Arrokoth: der rote Schneemann", landing: "Landung auf dem fernsten Objekt, das je aus der Nähe besucht wurde.", note: "Du stehst auf der kleinen Kugel. Die große hängt wie ein zweiter Himmel vor dir.", jumped: "In echt kämest du nur langsam oder gar nicht zurück.",
      spots: [["Zwei in einem", "Zwei Körper haben sich ganz sanft berührt und sind aneinander hängen geblieben."], ["Rot", "Die Farbe stammt wohl von Stoffen, die das Sonnenlicht in Jahrmilliarden verändert hat."], ["Ein Baustein", "So sahen die Bausteine der Planeten aus. New Horizons flog am 1. Januar 2019 vorbei."]] },
    en: { title: "Arrokoth: the red snowman", landing: "Landing on the most distant object ever visited close up.", note: "You stand on the small ball. The large one hangs before you like a second sky.", jumped: "In reality you might never come back down.",
      spots: [["Two in one", "Two bodies touched very gently and stayed stuck together."], ["Red", "The colour probably comes from stuff changed by sunlight over billions of years."], ["A building block", "The building blocks of planets looked like this. New Horizons flew past on 1 January 2019."]] },
  },
  build(ctx) {
    const sun = V(-0.6, 0.5, 0.62);
    const a = airless(ctx, { sun, sunSize: 0.05, light: 2.8, fill: 0.5, maps: { base: [150, 92, 68], spread: 34, stones: 600, pits: 200, seed: 253 }, rocks: 0x8a5442 });
    const { scene, lang, phone } = ctx;
    const big = mounded(95, phone ? 80 : 130);
    big.position.set(4, 95, -205);
    big.rotation.set(0.15, 0.2, 0.12);
    // the neck: where the two touch, the ground is brighter
    const at = big.geometry.attributes.position, tone = big.geometry.attributes.color;
    for (let i = 0; i < at.count; i++) {
      const bright = smooth(-at.getY(i) + (noise(at.getX(i) / 9, at.getZ(i) / 9) - 0.5) * 14, 58, 76);
      if (bright > 0) tone.setXYZ(i, tone.getX(i) * (1 + bright * 0.5), tone.getY(i) * (1 + bright * 0.8), tone.getZ(i) * (1 + bright));
    }
    // one body with a waist: it flares out of the ground we stand on and into the large half, narrow and bright between them
    const profile = Array.from({ length: 140 }, (_, i) => {
      const y = -8 + i * 0.27, far = (y - 9) / 17;
      // above the middle it draws in again and disappears inside the large half, so that no rim stands out
      return new THREE.Vector2(y < 12 ? 40 + 22 * far ** 4 + 6 * far ** 2 : 40.2 + (y - 12) * 0.4, y);
    });
    const waist = new THREE.LatheGeometry(profile, phone ? 160 : 360, Math.PI, Math.PI * 2);
    const spots = waist.attributes.position, shades = new Float32Array(spots.count * 3), red = new THREE.Color(0xa86450), pale = new THREE.Color(0xe6c2ae), mix = new THREE.Color();
    for (let i = 0; i < spots.count; i++) {
      const x = spots.getX(i), y = spots.getY(i), z = spots.getZ(i);
      const rough = 1 + (noise(x / 7 + y / 11, z / 7) - 0.5) * 0.2 + (noise(x / 2.2, z / 2.2 + y / 2.6) - 0.5) * 0.085 + (noise(x / 0.8 + y, z / 0.8) - 0.5) * 0.028;
      spots.setXYZ(i, x * rough * 1.25, y, z * rough * 0.85);
      const band = Math.exp(-(((y - 8 + (noise(x / 6, z / 6) - 0.5) * 6) / 5) ** 2));
      const patchy = 1 + smooth(noise(x / 9 + y / 7, z / 9), 0.55, 0.75) * 0.3 - smooth(noise(x / 5, z / 5 + y / 6), 0.58, 0.8) * 0.28 + (noise(x / 1.3 + y / 1.7, z / 1.3) - 0.5) * 0.35;
      mix.copy(red).lerp(pale, band).multiplyScalar((0.82 + noise(x / 3 + y / 4, z / 3) * 0.36) * (band > 0.6 ? 1 + (patchy - 1) * 0.4 : patchy)).toArray(shades, i * 3);
    }
    waist.setAttribute("color", new THREE.BufferAttribute(shades, 3));
    waist.computeVertexNormals();
    const neck = new THREE.Mesh(waist, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02 }));
    neck.position.set(5, 0, -203);
    scene.add(big, neck);
    // the collar of pale blocks where the two halves meet
    const chunk = new THREE.IcosahedronGeometry(1, 4), cp = chunk.attributes.position, cv = new THREE.Vector3();
    for (let i = 0; i < cp.count; i++) {
      cv.fromBufferAttribute(cp, i);
      cv.multiplyScalar(0.7 + noise(cv.x * 2.1 + cv.z, cv.y * 2.1) * 0.6);
      cp.setXYZ(i, cv.x, cv.y * 0.75, cv.z);
    }
    const blocks = new THREE.InstancedMesh(crease(chunk), new THREE.MeshStandardMaterial({ color: 0xc08c78, roughness: 0.9 }), phone ? 140 : 300);
    const scatter = rand(257), seat = new THREE.Object3D();
    for (let i = 0; i < blocks.count; i++) {
      const turn = (scatter() - 0.5) * 3.6, y = 9 + (scatter() - 0.5) * (scatter() < 0.7 ? 6 : 14), far = (y - 9) / 17;
      const r = (y < 12 ? 40 + 22 * far ** 4 + 6 * far ** 2 : 40.2 + (y - 12) * 0.4) * (0.985 + scatter() * 0.05);
      seat.position.set(5 + Math.sin(turn) * r * 1.25, y, -203 + Math.cos(turn) * r * 0.85);
      seat.scale.setScalar(0.25 + scatter() ** 4 * 1.4);
      seat.rotation.set(scatter() * 6, scatter() * 6, scatter() * 6);
      seat.updateMatrix();
      blocks.setMatrixAt(i, seat.matrix);
    }
    scene.add(blocks);
    tag(scene, lang === "de" ? "Die große Hälfte: etwa 20 km" : "The larger half: about 20 km", V(22, 66, -118), 4.2);
    tag(scene, lang === "de" ? "Der Hals" : "The neck", V(21, 13, -130), 3.2);
    // New Horizons on its way past: the gold box with its large dish and the power source on a boom (drawn large enough to be seen)
    const probe = new THREE.Group(), m = materials(), p = parts(probe);
    p.box(1.8, 0.8, 1.8, m.gold, [0, 0, 0], [0, 0.785, 0]);
    p.add(new THREE.SphereGeometry(1.5, 40, 20, 0, 6.3, 0, 0.75), m.white, [0, 1.6, 0], [Math.PI, 0, 0]);
    p.rod([0, 0.4, 0], [0, 1.0, 0], 0.08, m.metal);
    p.rod([1.0, 0, 0], [3.2, -0.2, 0], 0.07, m.metal);
    p.cyl(0.3, 0.3, 1.4, m.dark, [3.4, -0.2, 0], [0, 0, Math.PI / 2], 16);
    scene.add(probe);
    const name = tag(scene, lang === "de" ? "Sonde New Horizons: 1. Januar 2019" : "Probe New Horizons: 1 January 2019", V(0, 0, 0), 2.2);
    a.done();
    return {
      bloom: [0.5, 0.5, 0.8],
      update(dt, now) {
        const x = ((now * 1.6 + 22) % 70) - 35;
        probe.position.set(x, 24 + Math.sin(now * 0.2), -48);
        probe.rotation.set(0.5, now * 0.1, 0.35);
        name.position.set(x, 28.4, -48);
      },
    };
  },
};

// a jet of the comet: a narrow cone of gas and dust out of one spot, fanning out and thinning as it climbs, streaked and never still
function jet(scene, lean, k, phone) {
  const uniforms = { uTime: { value: k * 7 } };
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, phone ? 32 : 48, 40, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vRound, vNormalW, vEye; varying float vUp;
      void main() {
        float up = position.y, r = 0.35 + 8.0 * up + 3.0 * up * up;
        vec4 world = modelMatrix * vec4(position.x * r, up * 44.0, position.z * r, 1.0);
        vUp = up; vRound = vec3(position.x, up, position.z);
        vNormalW = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform float uTime; varying vec3 vRound, vNormalW, vEye; varying float vUp;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        vec2 round_ = normalize(vRound.xz);
        float streak = noise(vec3(round_ * 4.5, vUp * 2.5 - uTime * 0.7)) * 0.65 + noise(vec3(round_ * 11.0, vUp * 7.0 - uTime * 1.6)) * 0.35;
        float thick = pow(clamp(abs(dot(normalize(vEye), vNormalW)), 0.0001, 1.0), 2.2);
        float left = clamp(1.0 - vUp, 0.0001, 1.0);
        float alpha = thick * smoothstep(0.32, 0.85, streak) * pow(left, 1.7) * smoothstep(0.0, 0.02, vUp) * 0.85 + thick * pow(left, 6.0) * 0.25;
        gl_FragColor = vec4(vec3(0.72, 0.78, 0.9), alpha);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.rotation.set(lean[0], 0, lean[1]);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, move: (now) => (uniforms.uTime.value = now + k * 7) };
}

export const rosetta = {
  place: { de: "Abydos: hier blieb Philae", en: "Abydos: where Philae came to rest" },
  id: "rosetta", gravity: 0.0002, simGravity: 0.035, push: 0.55, speed: 1.4, reach: 36, pitch: 0.14, look: V(0, 14, -60),
  spots: [[-3.5, -7, 3], [10, -12, 4], [-12, -14, 4]],
  // a floor of dust between two walls of the comet
  height: heightOf({ seed: 261, rough: 1.1, bumps: 200, radius: 1900, shape: (x, z, h) => {
    const left = smooth(-x - 20 + noise(z / 9, 2) * 9, 0, 16) * (24 + noise(z / 17, 5) * 22);
    const back = smooth(-z - 44 + noise(x / 11, 8) * 12, 0, 18) * (20 + noise(x / 13, 1) * 30);
    const rough = (noise(x / 3, z / 3) - 0.5) * 6;
    return h + Math.max(left, back) + (left + back > 1 ? rough : 0);
  } }),
  shots: [{ x: 0, z: 6, yaw: 0, pitch: 0.14 }, { x: -2, z: -3, yaw: 0.34, pitch: -0.03 }, { x: 0, z: 0, yaw: -0.45, pitch: 0.32 }, { x: 0, z: 4, yaw: -0.15, pitch: 0.48 }],
  text: {
    de: { title: "Komet 67P: bei Philae", landing: "Landung auf dem Kometen 67P.", note: "Aus dem Boden strömen Gas und Staub. Der Komet ist etwa 4 km groß.", jumped: "Vorsicht: hier würde dich schon ein Hüpfer ins All tragen.",
      spots: [["Philae", "Der Lander hüpfte am 12. November 2014 zweimal und blieb schief im Schatten einer Wand liegen."], ["Die Strahlen", "Wo die Sonne das Eis erwärmt, schießt Gas heraus und reißt Staub mit."], ["Rosetta", "Die Sonde kreiste zwei Jahre um den Kometen. Am 30. September 2016 setzte sie auf und verstummte."]] },
    en: { title: "Comet 67P: with Philae", landing: "Landing on comet 67P.", note: "Gas and dust stream out of the ground. The comet is about 4 km across.", jumped: "Careful: here even a hop would carry you into space.",
      spots: [["Philae", "On 12 November 2014 the lander bounced twice and came to rest askew in the shadow of a wall."], ["The jets", "Where the Sun warms the ice, gas shoots out and drags dust with it."], ["Rosetta", "The probe circled the comet for two years. On 30 September 2016 it touched down and fell silent."]] },
  },
  build(ctx) {
    const sun = V(0.78, 0.45, -0.25);
    const a = airless(ctx, { sun, sunSize: 0.4, light: 3.8, fill: 0.5, maps: { base: [96, 90, 86], spread: 40, stones: 900, pits: 260, cracks: 40, seed: 263 }, rocks: 0x625c58 });
    const { scene, height, phone, lang } = ctx;
    // Philae: the small box with its solar plates, on three legs, lying askew
    const philae = new THREE.Group(), m = materials(), p = parts(philae);
    p.cyl(0.55, 0.55, 0.75, m.panel, [0, 0.8, 0], [0, 0, 0], 6);
    p.cyl(0.57, 0.57, 0.07, m.foil, [0, 1.2, 0], [0, 0, 0], 6);
    p.cyl(0.57, 0.57, 0.07, m.foil, [0, 0.42, 0], [0, 0, 0], 6);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * 6.2832 + 0.4;
      p.rod([Math.cos(t) * 0.4, 0.45, Math.sin(t) * 0.4], [Math.cos(t) * 1.25, -0.05, Math.sin(t) * 1.25], 0.035, m.metal);
      p.cyl(0.16, 0.18, 0.08, m.gold, [Math.cos(t) * 1.25, -0.08, Math.sin(t) * 1.25]);
    }
    p.rod([0.2, 1.22, 0], [0.55, 2.3, 0.2], 0.018, m.metal);
    p.rod([-0.25, 1.22, 0.1], [-0.7, 2.0, -0.2], 0.018, m.metal);
    p.box(0.24, 0.18, 0.2, m.dark, [0.1, 1.33, 0.25]);
    // more of her: the dark cells on each side, the ice screws under the feet, the drill, the antenna dish, a lamp that still blinks
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * 6.2832 + 0.5236;
      for (const y of [0.62, 0.98]) p.box(0.42, 0.3, 0.02, m.panel, [Math.sin(t) * 0.485, y, Math.cos(t) * 0.485], [0, t, 0]);
    }
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * 6.2832 + 0.4;
      for (const side of [-0.09, 0.09]) p.cyl(0.02, 0.001, 0.2, m.metal, [Math.cos(t) * 1.25 + side, -0.2, Math.sin(t) * 1.25], [0, 0, 0], 8);
      p.rod([Math.cos(t) * 0.45, 0.8, Math.sin(t) * 0.45], [Math.cos(t) * 0.95, 0.17, Math.sin(t) * 0.95], 0.022, m.foil);
    }
    p.cyl(0.05, 0.05, 0.7, m.metal, [0.3, 0.05, -0.2], [0, 0, 0], 10);
    p.add(new THREE.SphereGeometry(0.22, 32, 12, 0, 6.3, 0, 0.8), m.white, [-0.15, 1.5, -0.2], [Math.PI, 0, 0]);
    const beacon = light(1.1, "rgba(140,255,170,0.9)");
    beacon.position.set(0.55, 2.3, 0.2);
    philae.add(beacon);
    philae.scale.setScalar(1.5);
    philae.rotation.set(0.1, 0.5, 0.42);
    // set down so that the lowest foot just touches the ground under it
    const feet = [0, 1, 2].map((i) => V(Math.cos((i / 3) * 6.2832 + 0.4) * 1.25, -0.3, Math.sin((i / 3) * 6.2832 + 0.4) * 1.25).multiplyScalar(1.5).applyEuler(philae.rotation));
    philae.position.set(-4.5, Math.max(...feet.map((f) => height(-4.5 + f.x, -10 + f.z) - f.y)) - 0.04, -10);
    scene.add(philae);
    // Rosetta overhead: a box with very long wings
    const orbiter = new THREE.Group(), q = parts(orbiter);
    q.box(1.4, 1.2, 1.2, m.foil);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) q.box(1.9, 1.5, 0.05, m.panel, [s * (1.9 + k * 2), 0, 0]);
    q.add(new THREE.SphereGeometry(0.8, 32, 16, 0, 6.3, 0, 0.9), m.white, [0, -0.3, 0.9], [1.6, 0, 0]);
    // her dish, instruments, and the small thrusters that fire as she comes down
    q.add(new THREE.SphereGeometry(1.1, 40, 20, 0, 6.3, 0, 0.75), m.white, [0, 0.95, 0.2], [Math.PI, 0, 0]);
    for (const x of [-0.45, 0.1, 0.5]) q.cyl(0.14, 0.14, 0.45, m.dark, [x, 0.75, -0.3]);
    q.rod([0.5, 0.6, 0.5], [1.1, 2.1, 0.9], 0.04, m.metal);
    const jets_ = [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].map(([x, z]) => {
      q.cyl(0.12, 0.2, 0.25, m.metal, [x, -0.72, z]);
      const flame = light(1, "rgba(190,220,255,0.95)");
      flame.position.set(x, -1.25, z);
      orbiter.add(flame);
      return flame;
    });
    orbiter.position.set(9, 30, -55);
    orbiter.scale.setScalar(1.2);
    scene.add(orbiter);
    const flash = new THREE.PointLight(0xbcd8ff, 0, 40, 1.4);
    scene.add(flash);
    // how high her middle has to be so that no corner of body or wings reaches into the ground
    const corners = [[-11, -0.75, 0], [-6, -0.75, 0], [6, -0.75, 0], [11, -0.75, 0], [-0.7, -0.85, 0.6], [0.7, -0.85, -0.6]].map((c) => V(...c));
    const rest = (x, z, turn) => Math.max(...corners.map((c) => {
      const w = c.clone().multiplyScalar(1.2).applyEuler(turn);
      return height(x + w.x, z + w.z) - w.y;
    }));
    const lay = new THREE.Euler(0, 0, 0.04), bed = rest(12, -26, lay) + 0.05;
    const label = tag(scene, lang === "de" ? "Rosetta: setzt 2016 auf" : "Rosetta: touches down in 2016", V(9, 34, -55), 2);
    const random = rand(267), grains = phone ? 70 : 160;
    const puff_ = swarm(scene, 700, 0.45, 0xc8ccd8, { opacity: 0.7 }), puff = puff_.points;
    const specks = Array.from({ length: 700 }, () => [random() * 2 - 1, random() ** 2 * 1.6, random() * 2 - 1, 0.5 + random()]);
    // four spots where the Sun reaches the ice: from each a jet, and in it grains of dust that fly off
    const vents = [[13, -22, -0.1, -0.3], [-18, -30, -0.2, 0.22], [6, -46, -0.3, -0.12], [24, -38, 0, -0.38], [-28, -54, -0.15, 0.12], [34, -62, -0.25, -0.2], [-6, -72, -0.3, 0.28]].map(([x, z, tipX, tipZ], k) => {
      const beam = jet(scene, [tipX, tipZ], k, phone);
      beam.mesh.position.set(x, height(x, z) - 0.3, z);
      const way = V(0, 1, 0).applyEuler(beam.mesh.rotation);
      return { x, z, k, way, beam, dust: swarm(scene, grains, 0.22, 0xdfe6f4, { glowing: true, opacity: 0.55 }), seeds: Array.from({ length: grains }, () => [random(), random() - 0.5, random() - 0.5]) };
    });
    for (const v of vents) {
      const base = light(3, "rgba(220,232,255,0.4)");
      base.position.set(v.x, height(v.x, v.z) + 0.3, v.z);
      scene.add(base);
    }
    a.done();
    return {
      bloom: [0.7, 0.6, 0.72],
      update(dt, now) {
        // the end of Rosetta on 30 September 2016: she circles, sinks slowly, touches down in a puff of dust and falls silent
        const t = (now + 4) % 44, down = smooth(t, 12, 30);
        const hop = t > 30 && t < 36 ? Math.abs(Math.sin((t - 30) * 1.05)) * 2.2 * Math.exp(-(t - 30) * 0.45) : 0;
        orbiter.position.set(12 + Math.sin(now * 0.07) * 14 * (1 - down), 30 + (bed - 30) * down + hop, -55 + 29 * down);
        orbiter.rotation.set(0.5 * (1 - down), Math.sin(now * 0.09) * 0.5 * (1 - down), 0.2 * (1 - down) + 0.04 * down);
        // never into the ground on the way either
        orbiter.position.y = Math.max(orbiter.position.y, rest(orbiter.position.x, orbiter.position.z, orbiter.rotation) + hop);
        const braking = smooth(t, 24, 27) * (1 - smooth(t, 30, 30.3));
        jets_.forEach((f, i) => {
          f.visible = braking > 0;
          const flicker = braking * (0.8 + 0.4 * Math.abs(Math.sin(now * 37 + i * 2)));
          f.scale.set(flicker * 1.4, flicker * 2.6, 1);
        });
        flash.position.set(orbiter.position.x, orbiter.position.y - 1.6, orbiter.position.z);
        flash.intensity = braking * 60;
        label.position.set(orbiter.position.x, orbiter.position.y + 3.6, orbiter.position.z);
        const since = t - 30;
        puff.visible = since > 0 && since < 12;
        if (puff.visible) {
          specks.forEach(([dx, dy, dz, fast], i) => {
            const out = (1 - Math.exp(-since * 0.45)) * 16 * fast;
            puff_.set(i, 12 + dx * out, height(12, -26) + 0.3 + dy * since * 0.9 * fast - since * since * 0.015, -26 + dz * out * 0.7);
          });
          puff_.done();
          puff.material.opacity = 0.75 * (1 - since / 12);
        }
        for (const v of vents) {
          v.beam.move(now);
          const foot = height(v.x, v.z);
          v.seeds.forEach(([seed, rx, rz], i) => {
            const t = (seed + now * 0.11 + v.k * 0.2) % 1, far = t * 40, spread = 0.4 + t * 12;
            v.dust.set(i, v.x + v.way.x * far + rx * spread, foot + v.way.y * far, v.z + v.way.z * far + rz * spread);
          });
          v.dust.done();
        }
      },
    };
  },
};
