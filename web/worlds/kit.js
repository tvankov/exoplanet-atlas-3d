// The building blocks of the worlds (worlds/*.js): ground with craters and the curve of the body, its surface pictures, stones, skies with the Sun
// and planets at their true apparent size, instruments of the probes, and the opener that puts one world together on walk.js.
import * as THREE from "three";
import { walkWorld, sign } from "../walk.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rand = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
export const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// a crater: a bowl `depth` deep of radius r, with a raised rim
export const crater = (d, r, depth) => (d < r ? depth * ((d / r) ** 2 - 1) : 0) + depth * 0.3 * Math.exp(-(((d - r) / (r * 0.28)) ** 2));

// ---- the height of the ground
// g: { rough, bumps (number of small craters), craters: [[x,z,r,depth]], hills, seed, radius (of the body in m), shape(x,z,h) }
export function heightOf(g = {}) {
  const random = rand(g.seed ?? 5);
  const small = [];
  for (let i = 0; i < (g.bumps ?? 0); i++) {
    const a = random() * 6.2832, r = 0.5 + random() ** 3 * 9, d = 6 + r * 1.6 + random() ** 1.4 * 150; // none reaches the landing place
    small.push([Math.cos(a) * d, Math.sin(a) * d, r, r * (0.08 + random() * 0.12)]);
  }
  const all = [...small, ...(g.craters ?? [])];
  const rough = g.rough ?? 0.5, s = (g.seed ?? 5) * 13.7;
  return (x, z) => {
    const far = Math.hypot(x, z);
    let h = (noise(x / 11 + s, z / 11) - 0.5) * rough * 1.6 + (noise(x / 3 + s, z / 3) - 0.5) * rough * 0.35 + (noise(x / 0.8, z / 0.8 + s) - 0.5) * rough * 0.06;
    h *= 0.25 + 0.75 * smooth(far, 1, 8);
    for (let i = 0; i < all.length; i++) {
      // most craters are nowhere near: tell that cheaply first
      const c = all[i], dx = x - c[0], dz = z - c[1], r = c[2], q = dx * dx + dz * dz;
      if (q < 4 * r * r) h += crater(Math.sqrt(q), r, c[3]);
    }
    if (g.hills) h += smooth(far, 90, 260) * (noise(x / 70 + s, z / 70) * g.hills + noise(x / 21, z / 21) * g.hills * 0.25);
    if (g.shape) h = g.shape(x, z, h);
    if (g.radius) h -= (x * x + z * z) / (2 * g.radius); // the ground curves away: the horizon of a small body is near
    return h;
  };
}

// ---- surface pictures (one is 3 m wide), drawn once per world
function canvas(n) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}
function texture(c, repeat, colour) {
  const map = new THREE.CanvasTexture(c);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 16;
  return map;
}
// s: { base: [r,g,b], spread, stones (count), pits (count), cracks (count), seed }
export function surfaceMaps(s, repeat, n = 1024) {
  const [cc, c] = canvas(n), [hc, h] = canvas(n);
  const random = rand(s.seed ?? 11), [R, G, B] = s.base, spread = s.spread ?? 40;
  const rgb = (k) => `rgb(${Math.round(R + k)},${Math.round(G + k)},${Math.round(B + k)})`;
  const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  c.fillStyle = rgb(0);
  c.fillRect(0, 0, n, n);
  h.fillStyle = grey(120);
  h.fillRect(0, 0, n, n);
  // draw something also across the edges, so that the picture repeats without a seam
  const tiled = (x, y, r, draw) => {
    for (const dx of x < r ? [0, n] : x > n - r ? [0, -n] : [0]) for (const dy of y < r ? [0, n] : y > n - r ? [0, -n] : [0]) draw(x + dx, y + dy);
  };
  const dot = (g, x, y, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 6.2832);
    g.fill();
  };
  const soft = (g, x, y, r, inner, outer) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    dot(g, x, y, r, grad);
  };
  for (let i = 0; i < 90; i++) {
    const x = random() * n, y = random() * n, r = n * (0.04 + random() * 0.12), k = (random() - 0.5) * spread;
    tiled(x, y, r, (px, py) => soft(c, px, py, r, rgb(k).replace("rgb", "rgba").replace(")", ",0.55)"), rgb(k).replace("rgb", "rgba").replace(")", ",0)")));
  }
  for (let i = 0; i < 26000; i++) {
    const x = random() * n, y = random() * n, r = 0.6 + random() ** 4 * 3.5, k = (random() - 0.5) * spread * 2;
    const high = grey(120 + Math.round((random() - 0.3) * 60), 0.7);
    tiled(x, y, r, (px, py) => (dot(c, px, py, r, rgb(k)), dot(h, px, py, r, high)));
  }
  for (let i = 0; i < (s.stones ?? 700); i++) {
    const x = random() * n, y = random() * n, r = 1.5 + random() ** 3 * 12, k = (random() - 0.35) * spread * 1.1;
    // a grain with corners, never a neat round: each its own outline, lying any way
    const turn = random() * 6.2832, flat = 0.55 + random() * 0.4;
    const corners = Array.from({ length: 7 }, (_, j) => {
      const a = (j / 7) * 6.2832 + random() * 0.6, d = r * (0.55 + random() * 0.75);
      const u = Math.cos(a) * d, v = Math.sin(a) * d * flat;
      return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)];
    });
    const shape = (g, px, py, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      for (const [u, v] of corners) g.lineTo(px + u, py + v);
      g.fill();
    };
    tiled(x, y, r * 2, (px, py) => {
      shape(c, px + r * 0.3, py + r * 0.35, "rgba(0,0,0,0.22)");
      shape(c, px, py, rgb(k));
      shape(h, px, py, grey(165));
      soft(h, px - r * 0.15, py - r * 0.15, r * 0.7, grey(215, 0.9), grey(165, 0));
    });
  }
  for (let i = 0; i < (s.pits ?? 0); i++) {
    const x = random() * n, y = random() * n, r = 5 + random() ** 3 * 46;
    tiled(x, y, r * 1.4, (px, py) => {
      soft(h, px, py, r * 1.3, grey(165, 0.55), grey(130, 0));
      soft(h, px, py, r, grey(75, 0.65), grey(135, 0));
      soft(c, px, py, r, "rgba(0,0,0,0.11)", "rgba(0,0,0,0)");
    });
  }
  // old dust that was hit for billions of years: craterlets on craterlets, each with a lit and a shaded side
  for (let i = 0; i < (s.regolith ?? 0); i++) {
    const x = random() * n, y = random() * n, r = 2 + random() ** 5 * 26;
    tiled(x, y, r * 1.6, (px, py) => {
      soft(h, px, py, r * 1.45, grey(190, 0.6), grey(125, 0));
      soft(h, px, py, r, grey(70, 0.8), grey(125, 0));
      soft(c, px - r * 0.3, py - r * 0.3, r, "rgba(0,0,0,0.13)", "rgba(0,0,0,0)");
      soft(c, px + r * 0.4, py + r * 0.4, r * 0.9, "rgba(255,255,255,0.09)", "rgba(255,255,255,0)");
    });
  }
  for (let i = 0; i < (s.cracks ?? 0); i++) {
    let x = random() * n, y = random() * n, a = random() * 6.28;
    for (const [g, style, w] of [[c, "rgba(0,0,0,0.4)", 2], [h, grey(40, 0.8), 4]]) {
      let px = x, py = y, pa = a;
      const walk = rand(i * 7 + 1), path = [[px, py]];
      for (let k = 0; k < 9; k++) {
        pa += (walk() - 0.5) * 1.4;
        px += Math.cos(pa) * 22;
        py += Math.sin(pa) * 22;
        path.push([px, py]);
      }
      g.strokeStyle = style;
      g.lineWidth = w;
      // drawn again one picture further on each side: what leaves it comes back in on the other
      for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
        g.beginPath();
        for (const [qx, qy] of path) g.lineTo(qx + ox, qy + oy);
        g.stroke();
      }
    }
  }
  // the heights become the directions of the surface
  const from = h.getImageData(0, 0, n, n).data, out = h.createImageData(n, n);
  const at = (x, y) => from[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (at(x - 2, y) - at(x + 2, y)) * 2.2, dy = (at(x, y + 2) - at(x, y - 2)) * 2.2, d = Math.hypot(dx, dy, 1);
      out.data.set([128 + (127 * dx) / d, 128 + (127 * dy) / d, 128 + 127 / d, 255], (y * n + x) * 4);
    }
  h.putImageData(out, 0, 0);
  return { map: texture(cc, repeat, true), normalMap: texture(hc, repeat, false) };
}

// the ground itself: finer near the landing place; a second, far larger laying of the same picture hides the repeating
export function ground(height, maps, tint, phone, half = 420) {
  const parts = phone ? 260 : 400;
  const geometry = new THREE.PlaneGeometry(2, 2, parts, parts).rotateX(-Math.PI / 2);
  const at = geometry.attributes.position, uv = geometry.attributes.uv, colours = new Float32Array(at.count * 3);
  const bend = (u) => Math.sign(u) * (Math.abs(u) * 0.12 + Math.abs(u) ** 2.6 * 0.88) * half;
  for (let i = 0; i < at.count; i++) {
    const x = bend(at.getX(i)), z = bend(at.getZ(i)), y = height(x, z);
    at.setXYZ(i, x, y, z);
    uv.setXY(i, x / half / 2, -z / half / 2);
    const patch = 0.82 + noise(x / 6, z / 6) * 0.24 + noise(x / 31, z / 31) * 0.24 - 0.06;
    const t = tint?.(x, z, y) ?? [1, 1, 1];
    colours.set([patch * t[0], patch * t[1], patch * t[2]], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  height.surface = surfaceOf(geometry, parts);
  const material = new THREE.MeshStandardMaterial({ ...maps, vertexColors: true, roughness: 0.93, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPer = { value: (maps.map?.repeat.x ?? 1) / (2 * half) };
    shader.vertexShader = "varying vec3 vLand;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLand = position;");
    shader.fragmentShader = "uniform float uPer; varying vec3 vLand;\n" + untile(shader.fragmentShader).replace(
      "#include <map_fragment>",
      `vec3 lie = normalize(cross(dFdx(vLand), dFdy(vLand)));
      float steep = 1.0 - smoothstep(0.35, 0.7, abs(lie.y));
      vec2 side = (abs(lie.x) > abs(lie.z) ? vLand.zy : vLand.xy) * uPer;
      diffuseColor *= mix(untiled(map, vMapUv), untiled(map, side), steep);
      vec3 wide = untiled(map, vMapUv * 0.083 + 0.31).rgb, wider = untiled(map, vMapUv * 0.0117).rgb;
      float mean = dot(textureLod(map, vec2(0.5), 20.0).rgb, vec3(0.333)) + 0.001;
      diffuseColor.rgb *= clamp(mix(1.0, dot(wide, vec3(0.333)) / mean, 0.55) * mix(1.0, dot(wider, vec3(0.333)) / mean, 0.45), 0.6, 1.5);
      // close to the feet: fine grit, a fraction of the size of the first laying
      float close = 1.0 - smoothstep(3.0, 16.0, length(vViewPosition));
      vec2 turned = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 6.7;
      diffuseColor.rgb *= mix(1.0, clamp(dot(untiled(map, turned).rgb, vec3(0.333)) / mean, 0.55, 1.5), 0.45 * close * (1.0 - steep));`
    ).replace(
      "#include <normal_fragment_maps>",
      `vec3 mapN = untiled(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
      mapN.xy *= normalScale * (1.0 - steep);
      normal = normalize(tbn * mapN);
      vec2 fine = untiled(normalMap, turned).xy * 2.0 - 1.0, broad = untiled(normalMap, vMapUv * 0.19 + 0.53).xy * 2.0 - 1.0;
      normal = normalize(normal + tbn * vec3(fine * 0.55 * close + broad * 0.4, 0.0) * (1.0 - steep));`
    );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

// the height of the drawn ground itself: far off its triangles are large and pass under or over the reckoned height
// A small picture laid again and again shows its pattern. This reads it instead from shifted places that change from region to region
// (after Inigo Quilez, "texture repetition"), blended where the regions meet, so that no two stretches of ground are alike.
export function untile(fragment) {
  return `float uHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float uNoise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(uHash(i), uHash(i + vec2(1.0, 0.0)), f.x), mix(uHash(i + vec2(0.0, 1.0)), uHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  vec4 untiled(sampler2D picture, vec2 uv) {
    float level = uNoise(uv * 0.55) * 8.0, part = fract(level), step0 = floor(level);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    vec4 a = textureGrad(picture, uv + sin(vec2(3.0, 7.0) * step0), dx, dy);
    vec4 b = textureGrad(picture, uv + sin(vec2(3.0, 7.0) * (step0 + 1.0)), dx, dy);
    return mix(a, b, smoothstep(0.2, 0.8, part - 0.1 * dot(a.rgb - b.rgb, vec3(1.0))));
  }
` + fragment;
}

// the same for any ready material whose picture is laid many times over a wide ground
export function withoutRepeat(material) {
  material.onBeforeCompile = (shader) => {
    let code = shader.fragmentShader;
    for (const part of ["map_fragment", "normal_fragment_maps", "roughnessmap_fragment", "bumpmap_pars_fragment"])
      code = code.replace(`#include <${part}>`, THREE.ShaderChunk[part].replace(/texture2D\(\s*(map|normalMap|roughnessMap|bumpMap),/g, "untiled($1,"));
    shader.fragmentShader = untile(code);
  };
  return material;
}

export function surfaceOf(geometry, parts) {
  const at = geometry.attributes.position, row = parts + 1;
  const xs = Array.from({ length: row }, (_, i) => at.getX(i)), zs = Array.from({ length: row }, (_, i) => at.getZ(i * row));
  const find = (list, v) => {
    let lo = 0, hi = list.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (list[mid] <= v) lo = mid;
      else hi = mid;
    }
    return [lo, Math.min(1, Math.max(0, (v - list[lo]) / (list[lo + 1] - list[lo])))];
  };
  return (x, z) => {
    const [i, u] = find(xs, x), [j, v] = find(zs, z);
    const y = (a, b) => at.getY((j + b) * row + i + a);
    return u + v <= 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * u + (y(0, 1) - y(0, 0)) * v : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - u) + (y(1, 0) - y(1, 1)) * (1 - v);
  };
}

// soft shading over the surface, hard only where two faces really break apart (more than about 40 degrees)
export function crease(geometry, cos = 0.76) {
  if (geometry.index) return geometry.computeVertexNormals(), geometry; // shared corners are smooth as they are
  const p = geometry.attributes.position, faces = [], around = new Map(), normals = new Float32Array(p.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const key = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const keys = Array.from({ length: p.count }, (_, i) => key(i));
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i), b.fromBufferAttribute(p, i + 1), c.fromBufferAttribute(p, i + 2);
    const n = c.sub(b).cross(a.sub(b)).clone(), unit = n.clone().normalize(); // as long as the face is large
    faces.push({ n, unit });
    for (let j = 0; j < 3; j++) (around.get(keys[i + j]) ?? around.set(keys[i + j], []).get(keys[i + j])).push(faces.length - 1);
  }
  const sum = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const own = faces[(i / 3) | 0];
    sum.set(0, 0, 0);
    for (const f of around.get(keys[i])) if (faces[f].unit.dot(own.unit) > cos) sum.add(faces[f].n);
    sum.normalize().toArray(normals, i * 3);
  }
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// loose stones: { count, near, far, small, big, color, seed, sharp, maps }
export function stones(height, o) {
  const distant = (o.near ?? 1) >= 20;
  const group = new THREE.Group(), random = rand(o.seed ?? 3);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.roughness ?? 0.88, metalness: 0.02 });
  if (o.maps) {
    const grain = o.maps.map;
    grain.repeat.set(1, 1);
    material.addEventListener("dispose", () => (grain.dispose(), o.maps.normalMap.dispose()));
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = "varying vec3 vRock;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRock = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;");
      shader.fragmentShader = "uniform sampler2D uGrain; varying vec3 vRock;\n" + shader.fragmentShader.replace(
        "#include <map_fragment>",
        `vec3 face = normalize(cross(dFdx(vRock), dFdy(vRock)));
        vec3 by = pow(abs(face), vec3(4.0)); by /= by.x + by.y + by.z;
        float mean = dot(textureLod(uGrain, vec2(0.5), 20.0).rgb, vec3(0.333)) + 0.001;
        float grit = dot(texture2D(uGrain, vRock.zy * 1.1).rgb * by.x + texture2D(uGrain, vRock.xz * 1.1).rgb * by.y + texture2D(uGrain, vRock.xy * 1.1).rgb * by.z, vec3(0.333)) / mean;
        float fine = dot(texture2D(uGrain, vRock.xz * 4.3 + vRock.y).rgb, vec3(0.333)) / mean;
        diffuseColor.rgb *= clamp(mix(1.0, grit, 0.85) * mix(1.0, fine, 0.4), 0.5, 1.6);
        diffuseColor.rgb *= 1.0 + 0.3 * smoothstep(0.55, 0.95, abs(face.y));`
      );
    };
  }
  const base = new THREE.Color(o.color), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let shapeNo = 0; shapeNo < 3; shapeNo++) {
    // few large stones near the eye get the most triangles, the thousands of small and far ones fewer
    const large = (o.big ?? 0.3) > 0.5, count0 = o.count ?? 900;
    const detail = distant ? 4 : large ? (count0 <= 200 ? 7 : 9) : count0 > 2000 ? 4 : o.fine ? 5 : 4;
    const shape = new THREE.IcosahedronGeometry(1, detail);
    const at = shape.attributes.position, v = new THREE.Vector3(), k = shapeNo * 17 + (o.seed ?? 3);
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i);
      let s = 0.6 + noise(v.x * 1.6 + k, v.y * 1.6 + v.z * 1.1) * 0.65 + noise(v.z * 4.1 + k, v.x * 4.1 - v.y * 2.3) * 0.2;
      // jagged: broken rubble, with deep notches and flat breaks instead of round boulders
      if (o.jagged) s = 0.35 + noise(v.x * 2.1 + k, v.y * 2.1 + v.z * 1.6) * 1.15 + noise(v.z * 3.7 - k, v.x * 3.7 + v.y * 2.9) * 0.35;
      // weathered breaks: the widest parts are planed off, softly, and a fine grain lies over all
      if (o.sharp) {
        const limit = 1.0 + 0.22 * noise(v.x * 1.3 - k, v.y * 1.3 + v.z * 1.7);
        if (s > limit) s = limit + (s - limit) * 0.25;
      }
      s += (noise(v.x * 9 + k, v.y * 9 + v.z * 7) - 0.5) * 0.06;
      at.setXYZ(i, v.x * s, v.y * s, v.z * s);
    }
    crease(shape, o.jagged ? 0.86 : 0.76);
    const count = Math.ceil((o.count ?? 900) / 3);
    const mesh = new THREE.InstancedMesh(shape, material, count);
    for (let i = 0; i < count; i++) {
      const a = random() * 6.2832, near = o.near ?? 1, d = near + random() ** (o.spread ?? 1.7) * ((o.far ?? 40) - near);
      const x = Math.cos(a) * d, z = Math.sin(a) * d, s = (o.small ?? 0.03) + random() ** 3 * ((o.big ?? 0.3) - (o.small ?? 0.03));
      const tip = o.jagged ? 2.4 : 0.8;
      q.setFromEuler(e.set(random() * tip, random() * 6.3, random() * tip));
      // bedded in: on the lowest ground under it, and a good part of it below that
      const lie = height.surface ?? height, w = s * 0.7;
      const low = Math.min(lie(x, z), lie(x + w, z), lie(x - w, z), lie(x, z + w), lie(x, z - w));
      m.compose(V(x, low - s * (s > 0.2 ? 0.36 : 0.2), z), q, V(s, s * (0.5 + random() * 0.35), s * (0.7 + random() * 0.6)));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.copy(base).multiplyScalar(0.7 + random() * 0.65));
    }
    mesh.castShadow = (o.near ?? 1) < 20; // far ones throw no shadow one could see
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

// ---- skies
const picture = (name) => {
  const map = new THREE.TextureLoader().load(new URL(`../textures/${name}`, import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};

export function stars(count = 3500, far = 1500) {
  const group = new THREE.Group(), random = rand(91);
  const at = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const v = V(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize().multiplyScalar(far);
    at.set([v.x, v.y, v.z], i * 3);
    const b = 0.25 + random() ** 6 * 1.2, warm = random();
    col.set([b * (0.85 + warm * 0.25), b * 0.93, b * (1.1 - warm * 0.3)], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 2.1, sizeAttenuation: false, map: glowMap([[0, "rgba(255,255,255,1)"], [0.45, "rgba(255,255,255,0.9)"], [1, "rgba(255,255,255,0)"]]), transparent: true, vertexColors: true, fog: false, depthWrite: false }));
  points.frustumCulled = false;
  const way = new THREE.Mesh(new THREE.SphereGeometry(far * 1.05, 48, 24), new THREE.MeshBasicMaterial({ map: picture("milkyway_2k.jpg"), side: THREE.BackSide, color: 0xb4b2c6, fog: false, depthWrite: false }));
  way.rotation.set(0.7, 1.2, 0.4);
  way.renderOrder = -2;
  group.add(way, points);
  return group;
}

function glowMap(stops) {
  const [c, g] = canvas(256);
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
export function glow(size, stops, blending = THREE.AdditiveBlending) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(stops), transparent: true, depthWrite: false, fog: false, blending }));
  sprite.scale.setScalar(size);
  return sprite;
}

// the crown of the Sun: fine streamers of many lengths, thickest along a few great plumes
export function corona(seed, size) {
  const [c, g] = canvas(512), random = rand(seed);
  g.translate(256, 256);
  g.globalCompositeOperation = "lighter";
  const plumes = Array.from({ length: 6 }, () => random() * 6.2832);
  for (let i = 0; i < 900; i++) {
    const a = i < 620 ? random() * 6.2832 : plumes[i % 6] + (random() - 0.5) * 0.5;
    const long = 34 + random() ** 3 * (i < 620 ? 120 : 215), x = Math.cos(a), y = Math.sin(a);
    const fade = g.createLinearGradient(x * 14, y * 14, x * long, y * long);
    fade.addColorStop(0, "rgba(255,244,214,0.16)");
    fade.addColorStop(0.35, "rgba(255,190,110,0.06)");
    fade.addColorStop(1, "rgba(255,120,60,0)");
    g.strokeStyle = fade;
    g.lineWidth = 0.6 + random() * 2.6;
    g.beginPath();
    g.moveTo(x * 14, y * 14);
    const bend = (random() - 0.5) * 0.3;
    g.quadraticCurveTo(Math.cos(a + bend) * long * 0.55, Math.sin(a + bend) * long * 0.55, x * long, y * long);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  sprite.scale.setScalar(size);
  return sprite;
}

// the Sun as large as it looks from there (degrees across), towards `dir`
export function sunDisc(dir, degrees, far = 900) {
  const group = new THREE.Group(), r = far * Math.tan((degrees * Math.PI) / 360);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 7.6, 7), fog: false }));
  const halo = glow(r * 16, [[0, "rgba(255,250,235,1)"], [0.07, "rgba(255,240,210,0.55)"], [0.3, "rgba(255,220,170,0.08)"], [1, "rgba(255,200,150,0)"]]);
  group.add(disc, halo);
  group.position.copy(dir).multiplyScalar(far);
  disc.lookAt(0, 0, 0);
  return group;
}

// a planet or moon in the sky, `degrees` across, towards `dir`; the Sun light of the scene gives it its phase
export function skyBody(file, dir, degrees, far = 700) {
  const r = far * Math.sin((degrees * Math.PI) / 360);
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ map: picture(file), roughness: 1, fog: false }));
  body.position.copy(dir).multiplyScalar(far);
  return body;
}

// the sky of a world with air: colours at the horizon, in between and overhead, and the glow round the Sun
export function airSky({ low, mid, top, halo, sun, tight = 30, disc = 0, clouds = 0 }) {
  const col = (c) => ({ value: new THREE.Color(c) });
  const material = new THREE.ShaderMaterial({
    uniforms: { uLow: col(low), uMid: col(mid), uTop: col(top), uHalo: col(halo), uSun: { value: sun.clone() }, uTime: { value: 0 }, uTight: { value: tight }, uDisc: { value: disc }, uClouds: { value: clouds } },
    vertexShader: "varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      uniform vec3 uLow, uMid, uTop, uHalo, uSun; uniform float uTime, uTight, uDisc, uClouds; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.27 + noise(p * 4.7) * 0.15 + noise(p * 11.0) * 0.08; }
      void main() {
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.16, y));
        col = mix(col, uTop, smoothstep(0.18, 0.95, y));
        vec2 p = d.xz / (y + 0.14);
        col *= 1.0 + (fbm(p * 1.3 + fbm(p * 2.0) + uTime * 0.008) - 0.5) * uClouds * smoothstep(0.01, 0.18, y);
        float a = acos(clamp(dot(d, uSun), -1.0, 1.0));
        col += uHalo * (exp(-a * uTight * 0.18) * 0.35 + exp(-a * uTight) * 0.75);
        col = mix(col, vec3(1.0, 0.98, 0.95), uDisc > 0.0 ? smoothstep(uDisc * 1.2, uDisc * 0.8, a) : 0.0);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 32), material);
  sky.renderOrder = -3;
  sky.frustumCulled = false;
  return sky;
}

// what shiny metal mirrors: the sky above, the ground below, the Sun
export function mirror(renderer, scene, top, bottom, dir, strength = 0.6) {
  const room = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(10, 32, 24);
  const at = geometry.attributes.position, colours = new Float32Array(at.count * 3), a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) c.copy(b).lerp(a, smooth(at.getY(i), -2, 3)).toArray(colours, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  room.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.5, 8) }));
  lamp.position.copy(dir).multiplyScalar(8);
  room.add(lamp);
  const maker = new THREE.PMREMGenerator(renderer);
  scene.environment = maker.fromScene(room).texture;
  maker.dispose();
  scene.traverse((o) => o.material && (o.material.envMapIntensity = strength));
}

export function sunLight(scene, dir, colour, strength, phone, size = 22) {
  const light = new THREE.DirectionalLight(colour, strength);
  light.position.copy(dir).multiplyScalar(90);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(light.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 220 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
  scene.add(light);
  return light;
}

// ---- instruments
const crinkle = () => {
  const [c, g] = canvas(256), random = rand(8);
  g.fillStyle = "rgb(128,128,255)";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${90 + random() * 76},${90 + random() * 76},255,0.55)`;
    const x = random() * 256, y = random() * 256;
    const tips = [[0, 0], [(random() - 0.5) * 50, (random() - 0.5) * 50], [(random() - 0.5) * 50, (random() - 0.5) * 50]];
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      g.beginPath();
      for (const [u, v] of tips) g.lineTo(x + u + ox, y + v + oy);
      g.fill();
    }
  }
  return texture(c, 2, false);
};
const panelMap = () => {
  const [c, g] = canvas(256);
  g.fillStyle = "#9aa3b5";
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    g.fillStyle = `rgb(${14 + ((x * 7 + y * 3) % 9)},${26 + ((x * 5 + y) % 13)},${70 + ((x + y * 5) % 22)})`;
    g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
  }
  return texture(c, 1, true);
};
// painted sheet: joints between the plates, rivets along them, a little grime; the second picture says where it shines
function plateMaps() {
  const [cc, c] = canvas(256), [rc, r] = canvas(256), random = rand(23);
  c.fillStyle = "#f4f4f2";
  c.fillRect(0, 0, 256, 256);
  r.fillStyle = "rgb(0,135,0)";
  r.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const x = 8 + random() * 240, y = 8 + random() * 240, size = 1 + random() * 6;
    c.fillStyle = `rgba(90,80,70,${random() * 0.09})`;
    c.fillRect(x, y, size, size);
    r.fillStyle = `rgba(0,${80 + random() * 150},0,0.4)`;
    r.fillRect(x, y, size * 2, size);
  }
  for (const [g, style] of [[c, "#8d8b86"], [r, "rgb(0,220,0)"]]) {
    g.fillStyle = style;
    for (const at of [0, 128]) g.fillRect(at, 0, 2, 256), g.fillRect(0, at, 256, 2);
  }
  for (const at of [0, 128]) for (let k = 8; k < 256; k += 24) for (const [x, y] of [[at + 8, k], [k, at + 8]]) {
    c.fillStyle = "#a9a7a1";
    c.beginPath();
    c.arc(x, y, 2.2, 0, 6.2832);
    c.fill();
  }
  return { map: texture(cc, 1, true), rough: texture(rc, 1, false) };
}
// brushed metal: fine streaks of more and less shine
function brushMap() {
  const [c, g] = canvas(256), random = rand(29);
  g.fillStyle = "rgb(0,150,0)";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = random() * 256, y = random() * 256, len = 10 + random() * 90;
    g.fillStyle = `rgba(0,${60 + random() * 190},0,0.35)`;
    g.fillRect(x, y, len, 1);
    g.fillRect(x - 256, y, len, 1);
  }
  return texture(c, 2, false);
}
export function materials() {
  const make = (o) => new THREE.MeshStandardMaterial(o);
  const coat = (o) => new THREE.MeshPhysicalMaterial(o);
  const paint = plateMaps(), brushed = brushMap();
  return {
    // foil: crumpled, each crease with its own gleam
    gold: make({ color: 0xe0ac3c, roughness: 0.28, metalness: 1, normalMap: crinkle(), normalScale: new THREE.Vector2(1.4, 1.4) }),
    foil: make({ color: 0x9a9ca4, roughness: 0.3, metalness: 1, normalMap: crinkle(), normalScale: new THREE.Vector2(1.2, 1.2) }),
    // painted plates with their joints and rivets
    white: make({ color: 0xece9e0, map: paint.map, roughnessMap: paint.rough, roughness: 1, metalness: 0.1 }),
    dark: make({ color: 0x2e2e32, roughnessMap: brushed, roughness: 0.9, metalness: 0.6 }),
    metal: make({ color: 0xb8bcc4, roughnessMap: brushed, roughness: 0.55, metalness: 1 }),
    // solar cells under glass
    panel: coat({ map: panelMap(), roughness: 0.35, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
  };
}
// a box whose edges are rounded with radius r: every point of a finely cut box is drawn onto a smaller box plus r
function roundedBox(w, h, d, r) {
  const geometry = new THREE.BoxGeometry(w, h, d, 6, 6, 6);
  const at = geometry.attributes.position, normal = geometry.attributes.normal, v = new THREE.Vector3(), core = new THREE.Vector3(), half = V(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    // the cuts are gathered at the edges, where the bend is
    for (const k of ["x", "y", "z"]) {
      const full = half[k] + r, step = Math.round((v[k] / full + 1) * 3);
      v[k] = [-full, -half[k] - r * 0.6, -half[k], 0, half[k], half[k] + r * 0.6, full][step];
    }
    core.copy(v).clamp(half.clone().negate(), half);
    v.sub(core).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    at.setXYZ(i, core.x + v.x * r, core.y + v.y * r, core.z + v.z * r);
  }
  return geometry;
}

export function parts(group) {
  const add = (geometry, material, at = [0, 0, 0], turn) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  return {
    add,
    // bodies with rounded edges, which catch the light the way built things do
    box: (w, h, d, material, at, turn) => add(Math.min(w, h, d) > 0.09 ? roundedBox(w, h, d, Math.min(w, h, d) * 0.12) : new THREE.BoxGeometry(w, h, d), material, at, turn),
    cyl: (r1, r2, h, material, at, turn, sides = 32) => add(new THREE.CylinderGeometry(r1, r2, h, sides), material, at, turn),
    rod(a, b, r, material) {
      const from = V(...a), way = V(...b).sub(from);
      const mesh = add(new THREE.CylinderGeometry(r, r, way.length(), 8), material);
      mesh.position.copy(from).addScaledVector(way, 0.5);
      mesh.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
      return mesh;
    },
  };
}

// ---- words common to all worlds
export const COMMON = {
  en: { back: "← Back", close: "Close", skip: "Skip", jump: "Jump", move: "Walk: the circle on the left. Look round: drag the picture." },
  de: { back: "← Zurück", close: "Schließen", skip: "Überspringen", jump: "Springen", move: "Gehen: der Kreis links. Umsehen: am Bild ziehen." },
  ja: { back: "← 戻る", close: "閉じる", skip: "スキップ", jump: "ジャンプ", move: "歩く：左の円。見回す：画面をドラッグ。" },
  bg: { back: "← Назад", close: "Затвори", skip: "Пропусни", jump: "Скок", move: "Ходене: кръгът вляво. Оглеждане: плъзни картината." },
};

// a name board and its circle must stand free: the circle goes to the flattest patch beside its post and lies on the
// ground there, and no stone may stick into the board, the post or the circle
export function clearMarks(scene, marks, height) {
  const uneven = (x, z) => {
    let low = height(x, z), high = low;
    for (let k = 0; k < 12; k++) {
      const h = height(x + Math.cos(k * 0.5236) * 0.5, z + Math.sin(k * 0.5236) * 0.5);
      (low = Math.min(low, h)), (high = Math.max(high, h));
    }
    return high - low;
  };
  for (const m of marks) {
    let spot = [m.x, m.z + 0.7], least = uneven(...spot);
    for (const [dx, dz] of [[0, 0.5], [-0.5, 0.2], [0.5, 0.2], [-0.9, -0.5], [0.9, -0.5], [0, 1.1], [-0.8, 0.8], [0.8, 0.8]]) {
      const x = m.x + dx, z = m.z + 0.7 + dz, value = uneven(x, z);
      if (least > 0.05 && value < least - 0.02) (spot = [x, z]), (least = value);
    }
    const at = m.ring.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, height(spot[0] + at.getX(i), spot[1] + at.getZ(i)) + 0.05);
    m.ring.position.set(spot[0], 0, spot[1]);
    m.ring.geometry.computeBoundingSphere();
    m.spot = spot;
  }
  const matrix = new THREE.Matrix4(), centre = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Quaternion(), place = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((mesh) => {
    if (!mesh.isInstancedMesh || !/Icosahedron|Dodecahedron/.test(mesh.geometry.type)) return;
    mesh.geometry.computeBoundingSphere();
    let moved = false;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(mesh.matrixWorld).decompose(place, turn, size);
      centre.copy(place);
      const r = mesh.geometry.boundingSphere.radius * Math.max(size.x, size.y, size.z) * 0.8, top = centre.y + r;
      const hit = r > 0.035 && marks.some((m) => {
        const post = Math.hypot(centre.x - m.x, centre.z - m.z), ring = Math.hypot(centre.x - m.spot[0], centre.z - m.spot[1]);
        const board = height(m.x, m.z) + 1.45;
        return post < r + 0.3 || (ring < r + 0.55 && top > height(centre.x, centre.z) + 0.07) || (post < r + 0.8 && top > board);
      });
      if (!hit) continue;
      mesh.getMatrixAt(i, matrix);
      matrix.decompose(place, turn, size);
      mesh.setMatrixAt(i, matrix.compose(place, turn, size.set(0, 0, 0)));
      moved = true;
    }
    if (moved) mesh.instanceMatrix.needsUpdate = true;
  });
}

// one world on walk.js. world: { id, text: {de, en}, gravity, push, simGravity, speed, reach, blocks: [[x,z,r]], spots: [[x,z,reach]], pitch, exposure,
//   height (walk worlds), watch + period (watched worlds), slider, build(ctx) -> { update, watch, time } }
export function openWorld(world, lang, opts = {}) {
  const t = world.text[lang] ?? world.text.en;
  const tx = { ...(COMMON[lang] ?? COMMON.en), title: t.title, landing: t.landing, note: t.note, jumped: t.jumped, spots: t.spots, time: t.time };
  const height = world.height ?? (() => 0);
  return walkWorld(
    {
      id: `world-${world.id}`, tx, gravity: world.gravity ?? 9.81, push: world.push, simGravity: world.simGravity, speed: world.speed,
      watch: world.watch, still: world.still, spare: world.spare, period: world.period, brisk: world.brisk, runsOn: world.runsOn, again: world.again, story: t.story, shots: world.shots, tourShots: world.tourShots, linger: world.linger, hush: world.hush, pitch: world.pitch, voice: world.text[lang] ? lang : "en",
      path: world.arrive?.path ?? [V(30, 130, 95), V(0, 24, 28), V(0, 0, 4)],
      aim: world.arrive?.aim,
      land: world.arrive?.seconds,
      look: [V(0, height(0, -8), -10), world.look ?? V(0, 1, -8)],
      build({ renderer, scene, camera, phone, slider }) {
        const speech = world.text[lang] ? lang : "en";
        renderer.toneMappingExposure = world.exposure ?? 1;
        camera.near = 0.08;
        camera.far = 4000;
        camera.updateProjectionMatrix();
        const made = world.build({ renderer, scene, camera, phone, slider, height, t, lang: speech, quiet: !!opts.backdrop }) ?? {};
        const reader = new THREE.Vector3();
        const marks = (world.spots ?? []).map(([x, z, reach = 3], i) => {
          const y = height(x, z);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.8, roughness: 0.4 }));
          post.position.set(x, y + 0.75, z);
          const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: sign(t.spots[i][0]), transparent: true, fog: false, toneMapped: false }));
          board.position.set(x, y + 1.68, z);
          board.lookAt(0, y + 1.6, 6);
          // (where the tour comes from any side, the board turns to the eye)
          // a board one walks right up to (or is led through) goes out of the way
          board.onBeforeRender = (r, sc, cam) => {
            cam.getWorldPosition(reader);
            if (world.turning) board.rotation.set(0, Math.atan2(reader.x - x, reader.z - z), 0), board.updateMatrixWorld();
            board.material.opacity = THREE.MathUtils.smoothstep(reader.distanceTo(board.position), 1.8, 3.2);
          };
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dd8ff, transparent: true, opacity: 0.7, depthWrite: false }));
          ring.position.set(x, height(x, z + 0.7) + 0.08, z + 0.7);
          scene.add(post, board, ring);
          return { x, z, reach, ring, parts: [post, board, ring] };
        });
        clearMarks(scene, marks, height);
        // the name of the spot stands in the sky ahead
        const place = world.place?.[speech];
        if (place) {
          const name = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(place), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
          name.scale.set(7.2, 1.8, 1);
          name.position.set(-1.5, Math.max(0, height(-1.5, -26)) + 6.5, -26);
          // seen from near it would fill the top of the picture and be cut off at its edge: it fades as one comes up to it
          const eye = new THREE.Vector3();
          // (on a way down of its own it stays away until one is nearly there: one would fly through it)
          name.onBeforeRender = (r, sc, cam) => (name.material.opacity = THREE.MathUtils.smoothstep(cam.getWorldPosition(eye).distanceTo(name.position), 21, 28) * (world.arrive ? 1 - THREE.MathUtils.smoothstep(eye.y, 4, 9) : 1));
          scene.add(name);
        }
        return {
          marks,
          ground: height,
          keep(x, z) {
            for (const [bx, bz, r] of world.blocks ?? []) {
              const d = Math.hypot(x - bx, z - bz);
              if (d < r && d > 1e-6) (x = bx + ((x - bx) / d) * r), (z = bz + ((z - bz) / d) * r);
            }
            if (world.edge !== undefined) z = Math.max(z, world.edge); // no walking over a cliff
            const far = Math.hypot(x, z), reach = world.reach ?? 45;
            return far > reach ? [(x * reach) / far, (z * reach) / far] : [x, z];
          },
          ...made,
        };
      },
    },
    opts
  );
}
