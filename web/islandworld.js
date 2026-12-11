// The island of Rocket Engineer in 3D (rocket3d.js): its ground, the sea, rocks, palms, bushes, the buildings for each part of the rocket,
// the pad, and the light of a late afternoon. A play model: the island is made up, and nothing in it is to scale. Everything is made in code
// (no pictures loaded), so that it costs little to download.
import * as THREE from "three";
import { ORBIT_MS } from "./rocketsim.js";

// ---------------------------------------------------------------- the ground (pure functions)
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => noise(x, z) * 0.5 + noise(x * 2.1, z * 2.1) * 0.25 + noise(x * 4.3, z * 4.3) * 0.125;
export const ISLAND_R = 300;
export const PAD_R = 45;
export const PAD_H = 6;
// the buildings around the pad (x, z, radius of the flat ground); the camera looks from the south east, so they stand behind and beside the pad
export const SITES = [
  { id: "assembly", x: -95, z: -45, r: 30 },
  { id: "engines", x: -70, z: 75, r: 26 },
  { id: "tanks", x: -15, z: -115, r: 26 },
  { id: "payload", x: -140, z: 30, r: 18 },
  { id: "control", x: 100, z: 15, r: 18 },
];
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// the height of the ground in metres of the picture; below 0 is the sea
export function heightAt(x, z) {
  const ang = Math.atan2(z, x);
  const r = Math.hypot(x, z) / (ISLAND_R * (0.8 + 0.35 * noise(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + 5)));
  const land = 1 - smooth(0.45, 1, r);
  const hills = fbm(x / 70 + 3, z / 70 + 3);
  // a hill to the north east, the pad on flat ground in the middle
  const peak = Math.exp(-((x - 120) ** 2 + (z + 110) ** 2) / 9000) * 45;
  let h = land * (14 + hills * 22) + peak * land - 6;
  // a wide plain in the middle, for the pad and the buildings, with gentle waves of ground
  const plain = smooth(230, 150, Math.hypot(x, z));
  h = h * (1 - plain) + (PAD_H + 1.5 + (hills - 0.4) * 4) * plain;
  let flat = smooth(PAD_R * 1.6, PAD_R, Math.hypot(x, z));
  for (const s of SITES) flat = Math.max(flat, smooth(s.r * 1.7, s.r, Math.hypot(x - s.x, z - s.z)));
  return h * (1 - flat) + PAD_H * flat;
}

// how high the rocket is shown, from the share of the flight (0 to 1) and the speed reached: up to 2,500 m of the picture at orbital speed
export function shownHeight(share, dv) {
  const top = 2500 * Math.min(1.2, Math.max(0, dv) / ORBIT_MS);
  return top * share * share;
}

// the size of a stage in the picture: the height grows with the volume of its propellant, the width with its engines (a picture, not to scale)
export const ENGINE_SIZE = { F1: 1, RS25: 0.62, RL10: 0.34 };
export function stageSize(st) {
  const height = 3.3 * Math.cbrt(st.propT);
  const radius = Math.max(1.1, 2.3 * ENGINE_SIZE[st.engine] * Math.sqrt(st.count));
  return { height, radius };
}

// ---------------------------------------------------------------- the look: warm afternoon light, haze at the horizon
export const SUN_DIR = new THREE.Vector3(-0.35, 0.4, -0.85).normalize(); // behind the island as seen at the start, so that the sea glitters in front of it
const HAZE = "vec3(0.86, 0.85, 0.82)";
// the sky as a function, shared by the sky dome and the reflections in the sea
const SKY_GLSL = `
  vec3 skyColour(vec3 d, vec3 sun, float dark) {
    float y = max(d.y, 0.0);
    vec3 zenith = vec3(0.20, 0.42, 0.78);
    vec3 horizon = ${HAZE};
    vec3 c = mix(horizon, zenith, pow(y, 0.35));
    float s = max(dot(d, sun), 0.0);
    c += vec3(1.0, 0.82, 0.6) * (pow(s, 8.0) * 0.2 + pow(s, 64.0) * 0.45);
    vec3 space = mix(vec3(0.05, 0.08, 0.18), vec3(0.0, 0.0, 0.02), pow(y, 0.4));
    return mix(c, space, dark);
  }`;
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uDark: { value: 0 }, uSun: { value: SUN_DIR } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform float uDark; uniform vec3 uSun; varying vec3 vDir; ${SKY_GLSL}
      void main(){
        vec3 c = skyColour(normalize(vDir), uSun, uDark);
        float s = max(dot(normalize(vDir), uSun), 0.0);
        c += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s) * 6.0; // the disc of the Sun
        if (vDir.y < 0.0) c = mix(c, ${HAZE} * 0.8, min(1.0, -vDir.y * 8.0) * (1.0 - uDark));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// the height of the island as a texture, so that the sea knows how deep it is (shallow turquoise, foam at the beach)
const LAND_SPAN = 900;
function landTexture() {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * LAND_SPAN;
      const z = (j / (N - 1) - 0.5) * LAND_SPAN;
      const h = heightAt(x, z);
      const v = Math.round(Math.min(1, Math.max(0, (h + 20) / 40)) * 255); // -20 m to +20 m
      data.set([v, v, v, 255], (j * N + i) * 4);
    }
  const t = new THREE.DataTexture(data, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// The sea: its surface is made of many small moving bumps (noise in several sizes, each drifting its own way). Each bump catches the Sun on
// its own, which makes the glitter; the sky is mirrored more at a flat angle; the depth from the island's height gives turquoise shallows and
// foam at the beach.
function oceanMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDark: { value: 0 },
      uCam: { value: new THREE.Vector3() },
      uLand: { value: landTexture() },
      uSun: { value: SUN_DIR },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform float uDark; uniform vec3 uCam; uniform sampler2D uLand; uniform vec3 uSun; varying vec3 vW; ${SKY_GLSL}
      vec2 hash2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
      // gradient noise with its slope: x = value, yz = slope
      vec3 gnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0), du = 30.0*f*f*(f*(f-2.0)+1.0);
        vec2 ga = hash2(i), gb = hash2(i+vec2(1,0)), gc = hash2(i+vec2(0,1)), gd = hash2(i+vec2(1,1));
        float va = dot(ga, f), vb = dot(gb, f-vec2(1,0)), vc = dot(gc, f-vec2(0,1)), vd = dot(gd, f-vec2(1,1));
        float v = va + u.x*(vb-va) + u.y*(vc-va) + u.x*u.y*(va-vb-vc+vd);
        vec2 g = ga + u.x*(gb-ga) + u.y*(gc-ga) + u.x*u.y*(ga-gb-gc+gd) + du*(u.yx*(va-vb-vc+vd) + vec2(vb,vc) - va);
        return vec3(v, g);
      }
      float vnoise(vec2 p){ return gnoise(p).x * 0.5 + 0.5; }
      void main(){
        vec2 p = vW.xz;
        float d = length(vW - uCam);
        // the slope of the surface, summed over sizes; the small ones fade with distance, so that the far sea does not flicker
        vec2 slope = vec2(0.0);
        float lost = 0.0, total = 0.0; // how much of the waves is too small to draw here: far away it becomes a broader sheen instead
        // the long swell first (hundreds of metres, it stays visible far out), then ever smaller waves
        float amp = 0.55, freq = 0.0035;
        float pixel = d * 0.0016 + 0.001; // about the size of a pixel on the sea, in metres
        mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
        vec2 q = p;
        for (int i = 0; i < 10; i++) {
          float lod = smoothstep(1.5, 5.0, 1.0 / (freq * pixel)); // a wave shorter than a few pixels would only flicker
          vec2 drift = vec2(cos(float(i) * 1.7), sin(float(i) * 1.7)) * uTime * (0.6 + float(i) * 0.35);
          vec3 n = gnoise(q * freq + drift * freq * 8.0);
          slope += n.yz * amp * lod;
          lost += amp * (1.0 - lod);
          total += amp;
          q = turn * q;
          freq *= 2.0;
          amp *= i < 2 ? 0.9 : 0.72;
        }
        vec3 n = normalize(vec3(-slope.x, 1.5, -slope.y));
        vec3 v = normalize(uCam - vW);
        // how deep: from the height of the island under this point
        vec2 uv = p / ${LAND_SPAN.toFixed(1)} + 0.5;
        float ground = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? texture2D(uLand, uv).r * 40.0 - 20.0 : -20.0;
        // the sea floor sinks away in a circle around the island, so that the lighter water ends round and soft, not at the square edge of
        // the height picture
        ground = mix(ground, -20.0, smoothstep(230.0, 520.0, length(p)));
        float depth = max(0.0, -ground);
        vec3 deep = vec3(0.01, 0.09, 0.14);
        vec3 mid = vec3(0.02, 0.30, 0.36);
        vec3 shallow = vec3(0.22, 0.70, 0.66);
        vec3 water = mix(shallow, mid, smoothstep(0.3, 5.0, depth));
        water = mix(water, deep, smoothstep(5.0, 20.0, depth));
        water = mix(vec3(0.88, 0.80, 0.62), water, smoothstep(0.0, 1.4, depth)); // the sand under very shallow water
        // light inside the water where the waves face the Sun
        water *= 0.65 + 0.5 * max(dot(n, uSun), 0.0);
        vec3 r = reflect(-v, n);
        r.y = abs(r.y);
        vec3 sky = skyColour(r, uSun, uDark);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 c = mix(water, sky, clamp(fres, 0.0, 1.0) * 0.75);
        // the glitter: a sharp mirror image of the Sun in every little wave, and a broad sheen around it
        vec3 h = normalize(uSun + v);
        float nh = max(dot(n, h), 0.0);
        // near: sharp sparkles; far, where the small waves are below a pixel: a wider, softer path of light, as their many tiny mirrors blur
        float rough = clamp(lost / total, 0.0, 1.0);
        float sharp = mix(900.0, 60.0, rough);
        c += vec3(1.0, 0.92, 0.78) * (pow(nh, sharp) * mix(9.0, 1.6, rough) + pow(nh, 120.0) * 0.6) * (1.0 - uDark);
        // foam where the waves break on the beach, moving in and out
        float edge = 1.0 - smoothstep(0.0, 1.8, depth);
        float lines = 0.5 + 0.5 * sin(depth * 6.0 - uTime * 1.4 + vnoise(p * 0.07) * 7.0);
        float foam = edge * smoothstep(0.45, 0.85, lines * (0.55 + 0.7 * vnoise(p * 0.6 + uTime * 0.2))) * step(-19.0, ground);
        c = mix(c, vec3(0.96, 0.97, 0.95), foam * 0.9);
        // haze towards the horizon
        vec3 fog = mix(${HAZE}, vec3(0.05, 0.08, 0.18), uDark);
        c = mix(c, fog, smoothstep(2500.0, 25000.0, length(vW.xz - uCam.xz)) * 0.8);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// roads from the pad to the buildings, as a distance to the nearest piece of road
function roadDistance(x, z) {
  let best = Infinity;
  for (const s of SITES) {
    const len2 = s.x * s.x + s.z * s.z;
    const t = Math.max(0, Math.min(1, (x * s.x + z * s.z) / len2));
    best = Math.min(best, Math.hypot(x - s.x * t, z - s.z * t));
  }
  return best;
}
const shadows = (o, cast = true, receive = true) => (o.traverse((m) => m.isMesh && ((m.castShadow = cast), (m.receiveShadow = receive))), o);
// photo textures (Poly Haven, CC0, see the README), 512 pixels, repeated; loaded only when the island is opened
const photoCache = {};
function photo(name) {
  if (photoCache[name]) return photoCache[name];
  const t = new THREE.TextureLoader().load(`textures/island/${name}.jpg`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return (photoCache[name] = t);
}
// against visible tiling: every repeat of a photo gets its own random shift (and for loose textures a mirror), and the repeats
// blend softly into each other (after Inigo Quilez, "texture repetition", technique 1). Textures in rows (ribs, roof tiles) are
// only shifted along their rows, by whole steps, so that the rows stay straight.
const NO_TILE = `
vec4 ntHash4(vec2 p) {
  return fract(sin(vec4(1.0 + dot(p, vec2(37.0, 17.0)), 2.0 + dot(p, vec2(11.0, 47.0)), 3.0 + dot(p, vec2(41.0, 29.0)), 4.0 + dot(p, vec2(23.0, 31.0)))) * 103.0);
}
vec4 ntCell(vec2 cell, float mode, float stepU) {
  vec4 o = ntHash4(cell);
  if (mode > 0.5) return vec4(floor(o.x * stepU) / stepU, 0.0, 1.0, 1.0); // rows: shift along u by whole steps, no mirror
  return vec4(o.xy, sign(o.zw - 0.5));
}
vec4 textureNoTile(sampler2D t, vec2 uv, float mode, float stepU) {
  vec2 i = floor(uv), f = fract(uv);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec4 a = ntCell(i, mode, stepU), b = ntCell(i + vec2(1.0, 0.0), mode, stepU);
  vec4 c = ntCell(i + vec2(0.0, 1.0), mode, stepU), d = ntCell(i + vec2(1.0, 1.0), mode, stepU);
  vec2 w = smoothstep(0.25, 0.75, f);
  vec4 ta = textureGrad(t, uv * a.zw + a.xy, dx * a.zw, dy * a.zw);
  vec4 tb = textureGrad(t, uv * b.zw + b.xy, dx * b.zw, dy * b.zw);
  vec4 tc = textureGrad(t, uv * c.zw + c.xy, dx * c.zw, dy * c.zw);
  vec4 td = textureGrad(t, uv * d.zw + d.xy, dx * d.zw, dy * d.zw);
  return mix(mix(ta, tb, w.x), mix(tc, td, w.x), w.y);
}
`;
// a material whose map is drawn without tiling; rows = steps across one repeat for row textures, 0 for loose ones
function untile(mat, rows = 0) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>" + NO_TILE)
      .replace("#include <map_fragment>", `#ifdef USE_MAP
        diffuseColor *= textureNoTile(map, vMapUv, ${rows > 0 ? "1.0" : "0.0"}, ${Math.max(1, rows).toFixed(1)});
      #endif`);
  };
  mat.customProgramCacheKey = () => "untile" + rows;
  return mat;
}
function islandMesh() {
  const g = new THREE.PlaneGeometry(ISLAND_R * 3, ISLAND_R * 3, 260, 260);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const colours = [];
  const kinds = []; // how much of the place is sand, grass and hard ground (road, concrete): it picks the photo for the detail
  const wet = new THREE.Color("#b49c72");
  const sand = new THREE.Color("#eadbb8");
  const dune = new THREE.Color("#d9c49a");
  const grass = new THREE.Color("#7f9a4e");
  const dark = new THREE.Color("#4e6e34");
  const rock = new THREE.Color("#8d8273");
  const road = new THREE.Color("#6d6a63");
  const concrete = new THREE.Color("#b8b5ad");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const grain = fbm(x / 6, z / 6);
    if (h < 0.4) c.copy(wet);
    else if (h < 4.2) c.copy(sand).lerp(dune, grain * 0.8);
    else c.copy(grass).lerp(dark, fbm(x / 22, z / 22) * 1.2).lerp(sand, smooth(5.5, 4.2, h));
    if (h > 30) c.lerp(rock, smooth(30, 38, h));
    if (h > 4 && roadDistance(x, z) < 3.2) c.copy(road).lerp(sand, 0.1 + grain * 0.15);
    if (Math.hypot(x, z) < PAD_R * 1.02) c.copy(concrete).multiplyScalar(0.92 + grain * 0.12);
    for (const s of SITES) if (Math.hypot(x - s.x, z - s.z) < s.r * 0.92) c.copy(concrete).multiplyScalar(0.94 + grain * 0.1);
    colours.push(c.r, c.g, c.b);
    let k = h < 4.2 ? [1, 0, 0] : [0, 1, 0];
    if (h >= 4.2 && h < 5.5) k = [smooth(5.5, 4.2, h), 1 - smooth(5.5, 4.2, h), 0];
    if ((h > 4 && roadDistance(x, z) < 3.2) || Math.hypot(x, z) < PAD_R * 1.02 || SITES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r * 0.92)) k = [0, 0, 1];
    kinds.push(...k);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute("kind", new THREE.Float32BufferAttribute(kinds, 3));
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  // the colour of a place stays as it is; the photo adds its detail (blades, grains), as the photo divided by its own average colour, in two
  // sizes mixed so that the repeat does not show
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tGrass = { value: photo("grass") };
    sh.uniforms.tSand = { value: photo("sand") };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 kind;\nvarying vec3 vKind;\nvarying vec2 vXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = kind;\nvXZ = (modelMatrix * vec4(position, 1.0)).xz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tGrass;\nuniform sampler2D tSand;\nvarying vec3 vKind;\nvarying vec2 vXZ;\n" +
        NO_TILE +
        "vec3 detail(sampler2D t, vec2 uv){ vec3 a = textureNoTile(t, uv, 0.0, 1.0).rgb * 0.6 + textureNoTile(t, uv * 0.21 + 0.37, 0.0, 1.0).rgb * 0.4; vec3 m = textureLod(t, vec2(0.5), 12.0).rgb; return a / max(m, vec3(0.05)); }")
      .replace("#include <color_fragment>", `#include <color_fragment>
        // grass in three sizes: blades, tufts, and big patches of drier and greener grass seen from far
        vec3 dg = pow(detail(tGrass, vXZ / 7.0), vec3(1.7)) * pow(detail(tGrass, vXZ / 38.0 + 0.5), vec3(2.6)) * pow(detail(tGrass, vXZ / 160.0 + 0.2), vec3(2.0));
        vec3 ds = detail(tSand, vXZ / 5.0);
        float lum = dot(ds, vec3(0.333));
        vec3 dh = vec3(mix(1.0, lum, 0.6));
        vec3 d = ds * vKind.x + dg * vKind.y + dh * vKind.z;
        diffuseColor.rgb *= mix(vec3(1.0), d, 0.85);`);
  };
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}
// boulders: a lumpy ball, flattened, along the beach and in groups on the land
function boulderGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + (noise(v.x * 1.6 + seed, v.z * 1.6 + v.y) - 0.5) * 0.55 + (noise(v.x * 5 + seed, v.y * 5) - 0.5) * 0.12;
    v.multiplyScalar(k);
    v.y *= 0.62;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function rocks() {
  const group = new THREE.Group();
  const shapes = [0, 1, 2, 3, 4].map((s) => boulderGeometry(s * 7.3));
  const mats = ["#9a8d79", "#8a7e6c", "#a89a83"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 }));
  let placed = 0;
  for (let i = 0; i < 2000 && placed < 110; i++) {
    const a = hash(i, 11) * Math.PI * 2;
    const r = 120 + hash(i, 12) * 320;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    // most stand where the land meets the sea, some up on the land
    const shore = h > -2.5 && h < 2.5;
    const land = h > 6 && hash(i, 13) < 0.12;
    if (!shore && !land) continue;
    if (roadDistance(x, z) < 9 || SITES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 8) || Math.hypot(x, z) < PAD_R + 12) continue;
    placed++;
    const size = (shore ? 2.5 : 1.8) + hash(i, 14) ** 2 * (shore ? 7 : 4);
    const b = new THREE.Mesh(shapes[i % shapes.length], mats[i % mats.length]);
    b.scale.set(size * (0.8 + hash(i, 15) * 0.5), size, size * (0.8 + hash(i, 16) * 0.5));
    b.rotation.y = hash(i, 17) * 6.28;
    b.position.set(x, h + size * 0.15, z);
    group.add(b);
    // a smaller one beside it, as in a group
    if (hash(i, 18) < 0.5) {
      const s2 = new THREE.Mesh(shapes[(i + 2) % shapes.length], mats[(i + 1) % mats.length]);
      const k = size * (0.35 + hash(i, 19) * 0.3);
      s2.scale.setScalar(k);
      s2.position.set(x + size * 1.1, heightAt(x + size * 1.1, z + size * 0.4) + k * 0.1, z + size * 0.4);
      group.add(s2);
    }
  }
  return shadows(group);
}
// a palm frond: a leaf picture (a stem with leaflets, drawn once) on a strip that bends down under its weight
let frondTexture = null;
function frondPicture() {
  if (frondTexture) return frondTexture;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const g = c.getContext("2d");
  g.strokeStyle = "#5b7a2c";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(64, 512);
  g.lineTo(64, 0);
  g.stroke();
  for (let y = 500; y > 10; y -= 11) {
    const t = y / 512;
    const len = 60 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 6;
    for (const side of [-1, 1]) {
      const shade = 70 + Math.floor(Math.random() * 50);
      g.strokeStyle = `rgb(${shade - 30}, ${shade + 60}, ${shade - 40})`;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(64, y);
      g.quadraticCurveTo(64 + side * len * 0.5, y - 6, 64 + side * len, y - 22 * t - 4);
      g.stroke();
    }
  }
  frondTexture = new THREE.CanvasTexture(c);
  frondTexture.colorSpace = THREE.SRGBColorSpace;
  return frondTexture;
}
function frondGeometry(length, droop) {
  const g = new THREE.PlaneGeometry(length * 0.5, length, 2, 10);
  g.translate(0, length / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const t = p.getY(i) / length;
    // out along z, rising a little and then bending down under its weight; the leaflets fold up along the stem
    p.setXYZ(i, x, t * length * 0.35 - t * t * droop * length + Math.abs(x) * 0.3, t * length);
  }
  g.computeVertexNormals();
  return g;
}
function palm(seed, leafMat, trunkMat) {
  const tree = new THREE.Group();
  const tall = 9 + hash(seed, 3) * 7;
  const lean = (hash(seed, 4) - 0.3) * 0.5;
  const dir = hash(seed, 5) * 6.28;
  // the trunk: a bent tube, thinner at the top
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push(new THREE.Vector3(Math.cos(dir) * lean * t * t * tall, t * tall, Math.sin(dir) * lean * t * t * tall));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tg = new THREE.TubeGeometry(curve, 16, 0.42, 7, false);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i) / tall;
    const c = curve.getPoint(Math.min(1, Math.max(0, y)));
    const k = 1.25 - y * 0.45 + (Math.sin(tp.getY(i) * 3.5) > 0.6 ? 0.06 : 0); // rings on the bark
    tp.setX(i, c.x + (tp.getX(i) - c.x) * k);
    tp.setZ(i, c.z + (tp.getZ(i) - c.z) * k);
  }
  tg.computeVertexNormals();
  tree.add(new THREE.Mesh(tg, trunkMat));
  const top = curve.getPoint(1);
  const crown = new THREE.Group();
  crown.position.copy(top);
  const n = 9 + Math.floor(hash(seed, 6) * 4);
  for (let k = 0; k < n; k++) {
    const len = 6 + hash(seed + k, 7) * 2.5;
    const f = new THREE.Mesh(frondGeometry(len, 0.55 + hash(seed + k, 8) * 0.4), leafMat);
    f.rotation.y = (k / n) * Math.PI * 2 + hash(seed + k, 9) * 0.4;
    f.rotation.x = -0.15 + hash(seed + k, 10) * 0.35;
    crown.add(f);
  }
  // coconuts
  for (let k = 0; k < 3; k++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), trunkMat);
    nut.position.set(Math.cos(k * 2.1) * 0.45, -0.35, Math.sin(k * 2.1) * 0.45);
    crown.add(nut);
  }
  tree.add(crown);
  return tree;
}
function palms() {
  const group = new THREE.Group();
  const trunk = new THREE.MeshStandardMaterial({ color: "#8a6f52", roughness: 0.95 });
  const leaf = new THREE.MeshStandardMaterial({ map: frondPicture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, color: "#ffffff" });
  let placed = 0;
  for (let i = 0; i < 1200 && placed < 70; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const r = PAD_R * 1.8 + hash(i, 2) * ISLAND_R;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 1.2 || h > 28) continue;
    if (roadDistance(x, z) < 8 || SITES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 6)) continue;
    // more of them near the beach
    if (h > 8 && hash(i, 20) < 0.6) continue;
    placed++;
    const p = palm(i, leaf, trunk);
    p.userData.phase = hash(i, 22) * 6.28;
    p.position.set(x, h - 0.4, z);
    p.scale.setScalar(0.9 + hash(i, 21) * 0.4);
    group.add(p);
  }
  return shadows(group, true, false);
}
// bushes: a few lumpy balls of green together
function bushes() {
  const group = new THREE.Group();
  // round, soft lumps: a fine sphere pushed in and out a little, with smooth shading and the grass photo as leafy speckle
  const shapes = [0, 1, 2].map((s) => {
    const g = new THREE.SphereGeometry(1, 24, 16);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const k = 1 + (noise(v.x * 2.2 + s * 7, v.y * 2.2 + v.z * 1.7) - 0.5) * 0.28;
      p.setXYZ(i, v.x * k, Math.max(-0.35, v.y) * k, v.z * k);
    }
    g.computeVertexNormals();
    return g;
  });
  // many small leaves in light and dark greens, drawn once
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#4e7f2e";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const l = 28 + hash(i, 71) * 34;
    g.fillStyle = `hsl(${88 + hash(i, 72) * 30}, ${45 + hash(i, 73) * 25}%, ${l}%)`;
    g.beginPath();
    g.ellipse(hash(i, 74) * 256, hash(i, 75) * 256, 2 + hash(i, 76) * 3, 1 + hash(i, 77) * 1.6, hash(i, 78) * 3.14, 0, Math.PI * 2);
    g.fill();
  }
  const leafy = new THREE.CanvasTexture(c);
  leafy.colorSpace = THREE.SRGBColorSpace;
  leafy.wrapS = leafy.wrapT = THREE.RepeatWrapping;
  leafy.repeat.set(3, 2);
  const greens = ["#ffffff", "#e8f4d8", "#d4e8c0", "#f4ffe0"].map((col) => new THREE.MeshStandardMaterial({ color: col, map: leafy, roughness: 0.85 }));
  let placed = 0;
  for (let i = 0; i < 2500 && placed < 140; i++) {
    const a = hash(i, 31) * Math.PI * 2;
    const r = PAD_R * 1.6 + hash(i, 32) * ISLAND_R;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 3 || h > 30) continue;
    if (roadDistance(x, z) < 6 || SITES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 3)) continue;
    placed++;
    const bush = new THREE.Group();
    const parts = 3 + Math.floor(hash(i, 33) * 4);
    for (let k = 0; k < parts; k++) {
      const s = 1.2 + hash(i + k, 34) * 1.6;
      const m = new THREE.Mesh(shapes[(i + k) % 3], greens[(i + k) % 4]);
      m.scale.set(s, s * 0.95, s);
      m.position.set((hash(i + k, 35) - 0.5) * 3.5, s * 0.6, (hash(i + k, 36) - 0.5) * 3.5);
      bush.add(m);
    }
    bush.position.set(x, h - 0.2, z);
    group.add(bush);
  }
  return shadows(group);
}
// a sign over a building: its name on a small board that always faces the camera, the same size near and far
function sign(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(250,248,242,0.92)";
  g.beginPath();
  g.roundRect(4, 4, 504, 104, 52);
  g.fill();
  g.fillStyle = "#1d2330";
  g.font = "600 50px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
  s.scale.set(0.2, 0.044, 1);
  s.renderOrder = 10;
  return s;
}
// a box whose texture is measured in metres (one repeat every 4 m on every side), so that walls of all sizes show the same plaster
function box(w, h, d, mat, unit = mat.userData?.unit ?? 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // +x, -x, +y, -y, +z, -z
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, (uv.getX(i) * faces[f][0]) / unit, (uv.getY(i) * faces[f][1]) / unit);
  }
  return new THREE.Mesh(g, mat);
}
// a gabled roof along x: two sloping planes of tiles, laid so that the rows of tiles run down the slope, a ridge on top and the
// two gable ends in the wall's plaster. The eaves hang 0.8 m over the walls and sit at y = 0.
function gableRoof(w, d, h, mat, wallMat) {
  const group = new THREE.Group();
  const over = 0.8;
  const k = h / (d / 2 + over); // the rise per metre
  const len = Math.hypot(d / 2 + over, h) + 0.3; // along the slope, a little past the ridge
  for (const s of [-1, 1]) {
    const plane = box(w + over * 2, 0.3, len, mat); // its top face is textured with u along the eave and v down the slope
    plane.rotation.x = s * Math.atan(k);
    plane.position.set(0, h / 2, (s * (d / 2 + over)) / 2);
    group.add(plane);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, w + over * 2, 10), mat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = h + 0.1;
  group.add(ridge);
  if (wallMat) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(-d / 2, over * k);
    shape.lineTo(0, h);
    shape.lineTo(d / 2, over * k);
    shape.lineTo(d / 2, 0);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: w - 0.02, bevelEnabled: false });
    g.translate(0, 0, -(w - 0.02) / 2);
    g.rotateY(Math.PI / 2);
    const uv = g.attributes.uv;
    const unit = wallMat.userData?.unit ?? 4;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / unit, uv.getY(i) / unit); // the extrusion's coordinates are in metres
    group.add(new THREE.Mesh(g, wallMat));
  }
  return group;
}
// a row of windows on one side of a building: a frame, the glass with a cross bar, a white sill below and a lintel above
const trimMat = new THREE.MeshStandardMaterial({ color: "#f6f3ec", roughness: 0.7 });
function windows(group, w, y, z, count, mat, frame) {
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w / count) * (i + 0.5);
    const f = box(2.2, 2.8, 0.3, frame);
    f.position.set(x, y, z);
    const pane = box(1.7, 2.3, 0.35, mat);
    pane.position.set(x, y, z);
    const bar = box(1.7, 0.12, 0.4, frame);
    bar.position.set(x, y + 0.25, z);
    const post = box(0.12, 2.3, 0.4, frame);
    post.position.set(x, y, z);
    const sill = box(2.7, 0.22, 0.7, trimMat);
    sill.position.set(x, y - 1.5, z + 0.2);
    const lintel = box(2.6, 0.35, 0.45, trimMat);
    lintel.position.set(x, y + 1.6, z + 0.05);
    group.add(f, pane, bar, post, sill, lintel);
  }
}
// a base of rough stone round the foot of a house, a little wider than its walls
const stoneMat = untile(new THREE.MeshStandardMaterial({ map: null, roughness: 0.95 }));
function plinth(group, w, d, x = 0, z = 0) {
  if (!stoneMat.map) stoneMat.map = photo("stone_base");
  const p = box(w + 0.6, 1.4, d + 0.6, stoneMat, 1.6);
  p.position.set(x, 0.7, z);
  group.add(p);
}
// a door with a frame, a step and a small roof over it, on the side of a house (x = side)
function door(group, side, y0, z, mat) {
  const s = Math.sign(side);
  const leaf = box(0.3, 3.6, 2.2, mat);
  leaf.position.set(side + s * 0.1, y0 + 1.8, z);
  const fr = box(0.25, 4.0, 2.8, trimMat);
  fr.position.set(side + s * 0.02, y0 + 2.0, z);
  const step = box(1.4, 0.4, 3.2, stoneMat);
  step.position.set(side + s * 0.7, y0 + 0.2, z);
  const canopy = box(1.6, 0.2, 3.4, trimMat);
  canopy.position.set(side + s * 0.8, y0 + 4.4, z);
  group.add(fr, leaf, step, canopy);
}
// gutters along both eaves of a gabled roof (as made by gableRoof) and a downpipe at one end
const gutterMat = new THREE.MeshStandardMaterial({ color: "#8a8f94", roughness: 0.4, metalness: 0.6 });
function gutters(group, w, d, y, x = 0, z = 0) {
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, w + 1.6, 8), gutterMat);
    g.rotation.z = Math.PI / 2;
    g.position.set(x, y - 0.1, z + s * (d / 2 + 0.9));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, y, 8), gutterMat);
    pipe.position.set(x + w / 2 + 0.4, y / 2, z + s * (d / 2 + 0.9));
    group.add(g, pipe);
  }
}
// the buildings, one for each part of the rocket; each one shows what is built in it, and its sign lights up when that part changes
export function buildings(tx) {
  const group = new THREE.Group();
  const wall = untile(new THREE.MeshStandardMaterial({ color: "#ffffff", map: photo("wall_painted"), roughness: 0.92 }));
  wall.userData.unit = 9; // spread the weathered plaster wide, so that its stains do not repeat like a wallpaper
  // the big hall is clad in ribbed metal sheet
  const sheet = untile(new THREE.MeshStandardMaterial({ color: "#f4f8fb", map: photo("corrugated"), roughness: 0.55, metalness: 0 }), 16); // 16 ribs a repeat
  const woodDoor = new THREE.MeshStandardMaterial({ color: "#5a3a26", roughness: 0.7 });
  const tiles = untile(new THREE.MeshStandardMaterial({ color: "#ffffff", map: photo("roof_tiles"), roughness: 0.8 }), 25); // about 25 columns of tiles a repeat
  tiles.userData.unit = 6; // the photo shows about 6 m of tiles
  const blue = new THREE.MeshStandardMaterial({ color: "#3a5f8a", roughness: 0.6 });
  const frame = new THREE.MeshStandardMaterial({ color: "#6b4a32", roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: "#2b3a48", roughness: 0.15, metalness: 0.3 });
  const grey = new THREE.MeshStandardMaterial({ color: "#8e939a", roughness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: "#d4d7dc", roughness: 0.3, metalness: 0.7 });
  const byId = {};
  for (const s of SITES) {
    const b = new THREE.Group();
    b.position.set(s.x, PAD_H, s.z);
    b.rotation.y = Math.atan2(-s.x, -s.z); // the front (+z) faces the pad
    group.add(b);
    const show = new THREE.Group(); // what is built here, standing in front of the building; filled when the rocket changes
    show.position.z = s.r * 0.55;
    b.add(show);
    const label = sign(tx.buildings[s.id]);
    b.add(label);
    byId[s.id] = { b, show, label, glow: 0, h: 0 };
  }
  // the assembly hall: tall, with a high door towards the pad (where the stages are put together)
  {
    const { b } = byId.assembly;
    const hall = box(40, 54, 34, sheet, 3.4); // ribs about 21 cm apart, like the trapezoid sheet of a hall (finer ones flicker)
    hall.position.y = 27;
    plinth(b, 40, 34);
    // a band of painted wall at the foot and a dark line under the cornice
    const foot = box(40.3, 4, 34.3, wall);
    foot.position.y = 3.4;
    b.add(foot);
    const door = box(14, 44, 0.6, blue);
    door.position.set(0, 22, 17.1);
    byId.assembly.door = door;
    // the inside, seen when the door rolls up
    const inside = box(13.6, 43.5, 0.3, new THREE.MeshStandardMaterial({ color: "#1a1c1e", roughness: 1 }));
    inside.position.set(0, 21.9, 16.95);
    b.add(inside);
    const cornice = box(41, 2.2, 35, tiles);
    cornice.position.y = 55;
    b.add(hall, door, cornice);
    for (const y of [10, 22, 34, 46]) {
      windows(b, 40, y, 17.05, 2, glass, frame);
      for (const g of b.children.slice(-4)) g.position.x += g.position.x > 0 ? 9 : -9;
    }
    byId.assembly.h = 57;
  }
  // the engine works: a long house with a tiled roof and big windows
  {
    const { b } = byId.engines;
    const hall = box(34, 11, 20, wall);
    hall.position.y = 5.5;
    const roof = gableRoof(34, 20, 6, tiles, wall);
    roof.position.y = 11;
    b.add(hall, roof);
    plinth(b, 34, 20);
    gutters(b, 34, 20, 11);
    door(b, 17, 0.4, 0, woodDoor);
    windows(b, 34, 6, 10.1, 6, glass, frame);
    const chimney = box(2, 6, 2, wall);
    chimney.position.set(11, 15, -3);
    b.add(chimney);
    byId.engines.chimney = chimney;
    byId.engines.h = 18;
  }
  // the tank factory: a house, and round tanks beside it (more of them for more propellant)
  {
    const { b } = byId.tanks;
    const hall = box(24, 10, 18, wall);
    hall.position.set(-9, 5, -5);
    const roof = gableRoof(24, 18, 5, tiles, wall);
    roof.position.set(-9, 10, -5);
    b.add(hall, roof);
    plinth(b, 24, 18, -9, -5);
    gutters(b, 24, 18, 10, -9, -5);
    door(b, -21, 0.4, -5, woodDoor);
    windows(b, 24, 5.5, 4.1, 4, glass, frame);
    for (const g of b.children.slice(-8)) g.position.x -= 9;
    byId.tanks.h = 16;
  }
  // the payload hall: a clean house with a glass dome
  {
    const { b } = byId.payload;
    const hall = box(20, 9, 16, wall);
    hall.position.y = 4.5;
    plinth(b, 20, 16);
    door(b, 10, 0.4, 0, woodDoor);
    const ledge = box(20.8, 0.6, 16.8, trimMat);
    ledge.position.y = 9;
    b.add(ledge);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.y = 9;
    b.add(hall, dome);
    windows(b, 20, 4.5, 8.1, 4, glass, frame);
    byId.payload.h = 16;
  }
  // the launch control: a low house with a terrace and a dish
  {
    const { b } = byId.control;
    const hall = box(22, 7, 14, wall);
    hall.position.y = 3.5;
    const roof = gableRoof(22, 14, 4, tiles, wall);
    roof.position.y = 7;
    const deck = box(22, 0.5, 5, frame);
    deck.position.set(0, 0.8, 9.5);
    const mast = box(0.6, 7, 0.6, grey);
    mast.position.set(7, 12, -4);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3), metal);
    bowl.rotation.x = -0.9;
    const dish = new THREE.Group(); // turns round the mast
    dish.position.set(7, 15.5, -4);
    dish.add(bowl);
    byId.control.dish = dish;
    b.add(hall, roof, deck, mast, dish);
    plinth(b, 22, 14);
    gutters(b, 22, 14, 7);
    door(b, -11, 0.4, 0, woodDoor);
    windows(b, 22, 4, 7.1, 5, glass, frame);
    byId.control.h = 18;
  }
  for (const k of Object.keys(byId)) byId[k].label.position.y = byId[k].h + 7;
  shadows(group);
  return { group, byId, metal };
}
// a cylinder between two points, for pipes, braces and rails
function rod(a, b, r, mat, sides = 6) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), sides), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
// yellow and black stripes, as a canvas texture
let hazardTexture = null;
function hazard() {
  if (hazardTexture) return hazardTexture;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 16;
  const g = c.getContext("2d");
  g.fillStyle = "#e8b81e";
  g.fillRect(0, 0, 128, 16);
  g.fillStyle = "#1d1d1b";
  for (let x = -16; x < 128; x += 16) {
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x + 8, 0);
    g.lineTo(x + 16, 0);
    g.lineTo(x + 8, 16);
    g.fill();
  }
  hazardTexture = new THREE.CanvasTexture(c);
  hazardTexture.colorSpace = THREE.SRGBColorSpace;
  hazardTexture.wrapS = THREE.RepeatWrapping;
  hazardTexture.repeat.set(24, 1);
  return hazardTexture;
}
export function padAndTower() {
  const group = new THREE.Group();
  const concrete = untile(new THREE.MeshStandardMaterial({ color: "#d2cfc6", map: photo("plaster"), roughness: 0.95 }));
  const steel = new THREE.MeshStandardMaterial({ color: "#c2463a", roughness: 0.6, metalness: 0.3 });
  const grey = new THREE.MeshStandardMaterial({ color: "#8d9297", roughness: 0.5, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: "#2e2e2c", roughness: 1 });
  const white = new THREE.MeshStandardMaterial({ color: "#eef0f0", roughness: 0.4, metalness: 0.2 });
  const top = PAD_H + 3;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 3, 48), concrete);
  pad.position.y = PAD_H + 1.5;
  group.add(pad);
  // a band of warning stripes round the edge
  const band = new THREE.Mesh(new THREE.CylinderGeometry(22.05, 22.05, 0.6, 64, 1, true), new THREE.MeshStandardMaterial({ map: hazard(), roughness: 0.8 }));
  band.position.y = top - 0.3;
  group.add(band);
  // the flame trench: an open channel under the rocket that leads the fire out to one side, with a wedge that splits it
  const trench = box(9, 0.3, 22, dark);
  trench.position.set(0, top + 0.02, 9.5);
  group.add(trench);
  for (const s of [-1, 1]) {
    const lip = box(0.6, 0.5, 22, concrete);
    lip.position.set(s * 4.8, top + 0.25, 9.5);
    group.add(lip);
  }
  const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 2.2, 3, 1), grey);
  wedge.rotation.x = Math.PI / 2;
  wedge.rotation.y = Math.PI / 2;
  wedge.position.set(0, top + 0.6, 2);
  group.add(wedge);
  // the launch table the rocket stands on: a steel ring on four legs, with hold-down clamps
  const table = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.45, 8, 32), grey);
  table.rotation.x = Math.PI / 2;
  table.position.y = top - 0.4;
  group.add(table);
  const clamps = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = box(1.2, 1.6, 1.2, grey);
    leg.position.set(Math.cos(a) * 5.6, top - 0.6, Math.sin(a) * 5.6);
    // each clamp turns on a hinge at its outer foot; at the liftoff it folds outwards and lets the rocket go
    const hinge = new THREE.Group();
    hinge.position.set(Math.cos(a) * 5.4, top - 0.3, Math.sin(a) * 5.4);
    hinge.rotation.y = -a;
    const clamp = box(0.7, 1.4, 0.7, dark);
    clamp.position.set(-0.35, 0.7, 0);
    hinge.add(clamp);
    clamps.push(hinge);
    group.add(leg, hinge);
  }
  // a railing round the pad
  const rail = new THREE.MeshStandardMaterial({ color: "#d8d8d2", roughness: 0.5, metalness: 0.5 });
  const posts = 40;
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) > 0.93 && Math.sin(a) > 0) continue; // a gap where the trench leaves the pad
    const p = new THREE.Vector3(Math.cos(a) * 21.3, top, Math.sin(a) * 21.3);
    group.add(rod(p, p.clone().setY(top + 1.1), 0.06, rail, 4));
    const a2 = ((i + 1) / posts) * Math.PI * 2;
    if (Math.abs(Math.sin(a2)) > 0.93 && Math.sin(a2) > 0) continue;
    const q = new THREE.Vector3(Math.cos(a2) * 21.3, top + 1.05, Math.sin(a2) * 21.3);
    group.add(rod(p.clone().setY(top + 1.05), q, 0.05, rail, 4));
  }
  // three lightning masts round the pad, tall and thin, with a wire between their tips
  const masts = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.6;
    const p = new THREE.Vector3(Math.cos(a) * 30, heightAt(Math.cos(a) * 30, Math.sin(a) * 30), Math.sin(a) * 30);
    const tipP = p.clone().setY(PAD_H + 80);
    group.add(rod(p, tipP, 0.5, white, 8), rod(tipP, tipP.clone().setY(tipP.y + 6), 0.12, grey, 4));
    masts.push(tipP.clone().setY(tipP.y + 5));
  }
  const wire = new THREE.MeshBasicMaterial({ color: "#3a3d40" });
  for (let i = 0; i < 3; i++) group.add(rod(masts[i], masts[(i + 1) % 3], 0.05, wire, 3));
  // the water tower for the deluge that cools the pad and damps the noise at the launch
  const wx = 34, wz = -24, wy = heightAt(wx, wz);
  const tankWater = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), white);
  tankWater.position.set(wx, wy + 22, wz);
  group.add(tankWater);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const foot = new THREE.Vector3(wx + Math.cos(a) * 4, wy, wz + Math.sin(a) * 4);
    group.add(rod(foot, new THREE.Vector3(wx + Math.cos(a) * 3, wy + 19, wz + Math.sin(a) * 3), 0.3, grey));
  }
  // its pipe down and across to the pad
  const pipeMat = new THREE.MeshStandardMaterial({ color: "#5f7d92", roughness: 0.5, metalness: 0.5 });
  const pts = [new THREE.Vector3(wx, wy + 17, wz), new THREE.Vector3(wx, wy + 1, wz), new THREE.Vector3(22, top - 1.2, -16), new THREE.Vector3(6, top + 0.4, -4)];
  for (let i = 0; i < pts.length - 1; i++) group.add(rod(pts[i], pts[i + 1], 0.45, pipeMat, 8));
  // fuel lines from the tower side to the launch table, low on the pad
  for (const [z, c] of [[1.2, "#e6e6e0"], [-1.2, "#7a8a3c"]]) {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3 });
    group.add(rod(new THREE.Vector3(-21, top + 0.35, z), new THREE.Vector3(-6, top + 0.35, z), 0.3, m, 8));
  }
  // flood lights on poles
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#fff2c8", emissiveIntensity: 0.6 });
  for (const a of [2.3, 3.9, 5.4]) {
    const x = Math.cos(a) * 27, z = Math.sin(a) * 27;
    const base = new THREE.Vector3(x, heightAt(x, z), z);
    const head = base.clone().setY(base.y + 14);
    group.add(rod(base, head, 0.18, grey, 6));
    const frame = box(3, 1.4, 0.5, grey);
    frame.position.copy(head);
    frame.lookAt(0, top + 10, 0);
    const glass = box(2.6, 1.0, 0.1, lamp);
    glass.position.set(0, 0, 0.3);
    frame.add(glass);
    group.add(frame);
  }
  // the tower stands a little beside the rocket; its height is set when the rocket changes
  const tower = new THREE.Group();
  tower.position.set(-17, top, 0);
  group.add(tower);
  shadows(group);
  // where the water of the deluge comes out: nozzles round the launch table and at the mouth of the trench
  const nozzles = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    nozzles.push(new THREE.Vector3(Math.cos(a) * 7.5, top + 0.4, Math.sin(a) * 7.5));
  }
  return { group, tower, steel, clamps, nozzles, trenchMouth: new THREE.Vector3(0, top, 21) };
}
// the service tower: four legs, cross braces in every storey, a platform with railing every 6 m, a lift shaft, swing arms to the
// rocket (the top one with a closed walkway for the crew) and a lightning rod on top
export function buildTower(tower, steel, height, reach = 12) {
  tower.clear();
  const grey = new THREE.MeshStandardMaterial({ color: "#8d9297", roughness: 0.5, metalness: 0.6 });
  const deck = new THREE.MeshStandardMaterial({ color: "#5b5f62", roughness: 0.8, metalness: 0.4 });
  const W = 2.2; // half the width
  for (let i = 0; i < 4; i++) {
    const leg = box(0.6, height, 0.6, steel);
    leg.position.set(i % 2 ? W : -W, height / 2, i < 2 ? W : -W);
    tower.add(leg);
  }
  const storey = 6;
  for (let y = 0; y + storey <= height + 0.1; y += storey) {
    // an X of braces on each of the four sides
    for (const [ax, az, bx, bz] of [[-W, W, W, W], [W, W, W, -W], [W, -W, -W, -W], [-W, -W, -W, W]]) {
      tower.add(rod(new THREE.Vector3(ax, y, az), new THREE.Vector3(bx, y + storey, bz), 0.12, steel, 4));
      tower.add(rod(new THREE.Vector3(bx, y, bz), new THREE.Vector3(ax, y + storey, az), 0.12, steel, 4));
    }
    const floor = box(W * 2 + 1.6, 0.3, W * 2 + 1.6, deck);
    floor.position.y = y + storey;
    tower.add(floor);
    for (const s of [-1, 1]) {
      const r1 = box(W * 2 + 1.6, 0.08, 0.08, grey);
      r1.position.set(0, y + storey + 1, s * (W + 0.8));
      const r2 = box(0.08, 0.08, W * 2 + 1.6, grey);
      r2.position.set(s * (W + 0.8), y + storey + 1, 0);
      tower.add(r1, r2);
    }
  }
  // the lift shaft on the far side
  const shaft = box(1.6, height, 1.6, new THREE.MeshStandardMaterial({ color: "#d9d6cf", roughness: 0.7 }));
  shaft.position.set(-W - 1.2, height / 2, 0);
  tower.add(shaft);
  // swing arms towards the rocket, at a third, two thirds and near the top
  // each arm turns on a hinge at the corner of the tower, so that it can swing away before the launch
  const arms = [];
  const hinge = (y, z) => {
    const h = new THREE.Group();
    h.position.set(W, y, z);
    tower.add(h);
    arms.push(h);
    return h;
  };
  for (const f of [0.35, 0.65]) {
    const y = Math.round((height * f) / storey) * storey;
    const h = hinge(y, -0.6);
    const arm = box(reach, 0.6, 1.2, steel);
    arm.position.set(reach / 2, 0, 0.6);
    const hose = rod(new THREE.Vector3(1, -0.4, 0.6), new THREE.Vector3(reach - 0.3, -1.8, 0.6), 0.22, deck, 6);
    h.add(arm, hose);
  }
  const yc = Math.max(storey, Math.floor((height - 2) / storey) * storey);
  const h = hinge(yc, -1.2);
  const walk = box(reach, 2.6, 2.4, new THREE.MeshStandardMaterial({ color: "#e9e7e1", roughness: 0.6 }));
  walk.position.set(reach / 2, 1.4, 1.2);
  const room = box(3, 3, 3.4, new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.6 }));
  room.position.set(reach - 1.2, 1.6, 1.2);
  h.add(walk, room);
  tower.userData.arms = arms;
  // the hammerhead crane and the lightning rod on top
  const crane = box(9, 0.8, 0.8, steel);
  crane.position.set(1.5, height + 1.2, 0);
  const rodTop = rod(new THREE.Vector3(0, height, 0), new THREE.Vector3(0, height + 9, 0), 0.12, grey, 4);
  tower.add(crane, rodTop);
  shadows(tower);
}

// ---------------------------------------------------------------- a small harbour where a ship brings rocket parts
const HARBOUR_ANGLE = 0.85; // towards the camera's usual side, between the control building and the engine works
function harbour() {
  const group = new THREE.Group();
  const dx = Math.cos(HARBOUR_ANGLE), dz = Math.sin(HARBOUR_ANGLE);
  // where the shore is: the first point outwards that is under water
  let shore = 150;
  while (shore < 420 && heightAt(dx * shore, dz * shore) > 0.3) shore += 2;
  const wood = new THREE.MeshStandardMaterial({ color: "#8b6b4a", roughness: 0.9 });
  const concrete = untile(new THREE.MeshStandardMaterial({ color: "#bdb9ae", map: photo("plaster"), roughness: 0.95 }));
  const steel = new THREE.MeshStandardMaterial({ color: "#d9a21e", roughness: 0.6, metalness: 0.3 });
  const pier = new THREE.Group();
  pier.position.set(dx * (shore - 6), 0, dz * (shore - 6));
  pier.rotation.y = -HARBOUR_ANGLE;
  group.add(pier);
  const LEN = 60;
  const deck = box(LEN, 1, 10, concrete);
  deck.position.set(LEN / 2, 1.6, 0);
  pier.add(deck);
  for (let x = 4; x < LEN; x += 8) for (const z of [-4.2, 4.2]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8, 8), wood);
    pile.position.set(x, -2.5, z);
    pier.add(pile);
  }
  // bollards and a crane on the pier
  for (let x = 10; x < LEN; x += 12) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 8), new THREE.MeshStandardMaterial({ color: "#2b2b2b" }));
    b.position.set(x, 2.5, 4.3);
    pier.add(b);
  }
  const crane = new THREE.Group();
  crane.position.set(LEN - 14, 2.1, -2);
  const mast = box(1.4, 22, 1.4, steel);
  mast.position.y = 11;
  const jib = box(1, 1, 20, steel);
  jib.position.set(0, 21.5, 7);
  const cable = box(0.08, 12, 0.08, new THREE.MeshStandardMaterial({ color: "#333" }));
  cable.position.set(0, 15.5, 15);
  crane.add(mast, jib, cable);
  pier.add(crane);
  // the ship alongside the pier, with a rocket stage lying on deck
  const ship = new THREE.Group();
  ship.position.set(LEN / 2 + 4, 0, 15);
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-26, -4.5);
  hullShape.lineTo(-26, 4.5);
  hullShape.lineTo(20, 4.5);
  hullShape.quadraticCurveTo(30, 0, 20, -4.5);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 6, bevelEnabled: false });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -2.5, 0);
  const hull = new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({ color: "#26415c", roughness: 0.6 }));
  const water = box(52, 0.6, 9.2, new THREE.MeshStandardMaterial({ color: "#a43226", roughness: 0.7 })); // the red below the water line
  water.position.set(-2, -2.2, 0);
  const bridge = box(7, 6, 8, new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.6 }));
  bridge.position.set(-21, 6.5, 0);
  const windowsBand = box(7.1, 1.1, 8.1, new THREE.MeshStandardMaterial({ color: "#1f2a33", roughness: 0.3, metalness: 0.4 }));
  windowsBand.position.set(-21, 8.2, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4, 12), new THREE.MeshStandardMaterial({ color: "#c43a2a" }));
  funnel.position.set(-23.5, 11, 0);
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 30, 24), new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.5 }));
  stage.rotation.z = Math.PI / 2;
  stage.position.set(3, 6.2, 0);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 1.2, 24), new THREE.MeshStandardMaterial({ color: "#1c1c1c" }));
  band.rotation.z = Math.PI / 2;
  band.position.set(-6, 6.2, 0);
  for (const x of [-8, 3, 14]) {
    const cradle = box(1.2, 1.4, 6, new THREE.MeshStandardMaterial({ color: "#3b3b3b" }));
    cradle.position.set(x, 3.9, 0);
    ship.add(cradle);
  }
  ship.add(hull, water, bridge, windowsBand, funnel, stage, band);
  pier.add(ship);
  shadows(group);
  return { group, ship };
}
// a few sea gulls that circle over the water, flapping now and then
function gulls() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#f5f5f2", roughness: 0.8, side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, 2.2, 0.15, 0.1, 0, 0, 0.35, 2.2, 0.15, 0.1, 2.0, 0.1, 0.5], 3));
  wingGeo.computeVertexNormals();
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.1, 3, 6), mat);
    body.rotation.x = Math.PI / 2;
    const left = new THREE.Mesh(wingGeo, mat);
    const right = new THREE.Mesh(wingGeo, mat);
    right.scale.x = -1;
    bird.add(body, left, right);
    bird.userData = { left, right, r: 230 + hash(i, 61) * 220, h: 22 + hash(i, 62) * 25, speed: (0.035 + hash(i, 63) * 0.03) * (hash(i, 64) < 0.5 ? 1 : -1), phase: hash(i, 65) * 6.28, cx: (hash(i, 66) - 0.5) * 200, cz: (hash(i, 67) - 0.5) * 200 };
    bird.scale.setScalar(1.3);
    group.add(bird);
    birds.push(bird);
  }
  return { group, birds };
}

// ---------------------------------------------------------------- trucks that carry what was changed to where it is needed
const RING = 40; // the trucks drive round the pad on this circle, outside the masts and lights
const TRUCK_SCALE = 2.2; // shown larger than real, so that they can be seen from the usual view (like the rest, a play model)
function siteStop(id) {
  const s = SITES.find((x) => x.id === id);
  const d = Math.hypot(s.x, s.z);
  const k = (d - s.r - 5) / d; // on the road, just in front of the building
  return new THREE.Vector3(s.x * k, 0, s.z * k);
}
// the way from one building to another (or to the pad): out along its road to the ring, round it, in along the other road
function route(from, to) {
  const a = siteStop(from);
  const pts = [a];
  const aF = Math.atan2(a.z, a.x);
  pts.push(new THREE.Vector3(Math.cos(aF) * RING, 0, Math.sin(aF) * RING));
  if (to === "pad") return pts.map(onGround);
  const b = siteStop(to);
  const aT = Math.atan2(b.z, b.x);
  let da = aT - aF;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  const n = Math.max(1, Math.ceil(Math.abs(da) / 0.15));
  for (let i = 1; i <= n; i++) {
    const t = aF + (da * i) / n;
    pts.push(new THREE.Vector3(Math.cos(t) * RING, 0, Math.sin(t) * RING));
  }
  pts.push(b);
  return pts.map(onGround);
}
const onGround = (p) => p.setY(heightAt(p.x, p.z) + 0.15);
function truck(kind) {
  const t = new THREE.Group();
  const paint = { engines: "#d8642a", tanks: "#f2f2ee", payload: "#2f6fb0", assembly: "#e3b51c" }[kind];
  const body = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#232527", roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2a35", roughness: 0.1, metalness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: "#a9adb2", roughness: 0.35, metalness: 0.7 });
  // the truck points along +x: the cab in front, the load behind
  const long = kind === "assembly" ? 16 : 9;
  const cab = box(2.6, 2.6, 2.5, body);
  cab.position.set(long / 2 - 1.3, 2.1, 0);
  const screen = box(0.1, 1.0, 2.2, glass);
  screen.position.set(long / 2 + 0.01, 2.6, 0);
  const chassis = box(long, 0.5, 2.3, dark);
  chassis.position.y = 1.0;
  t.add(cab, screen, chassis);
  for (let x = -long / 2 + 1.2; x < long / 2; x += long > 10 ? 3.2 : 3.6) {
    for (const z of [-1.15, 1.15]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 14), dark);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.55, z);
      t.add(w);
    }
  }
  const back = -1.5;
  if (kind === "tanks") {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, long - 5.4, 6, 16), steel);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(back, 2.45, 0);
    t.add(tank);
  } else if (kind === "engines") {
    const crate = box(4.6, 2.2, 2.2, new THREE.MeshStandardMaterial({ color: "#9b7a52", roughness: 0.9 }));
    crate.position.set(back, 2.35, 0);
    t.add(crate);
  } else if (kind === "payload") {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3, 18), new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.4 }));
    drum.position.set(back, 2.8, 0);
    t.add(drum);
  } else {
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, long - 3.6, 20), new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.45 }));
    stage.rotation.z = Math.PI / 2;
    stage.position.set(-1.6, 2.5, 0);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.6, 20), dark);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(-4, 2.5, 0);
    t.add(stage, ring);
  }
  return shadows(t, true, false);
}
// where the trucks go for each part that changed
const TRIPS = { engines: ["engines", "assembly"], tanks: ["tanks", "pad"], payload: ["payload", "assembly"], assembly: ["assembly", "pad"] };
// a smooth path on the ground: a curve through the points (centripetal, so that it does not overshoot at the corners)
function smoothPath(points) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => p.clone().setY(0)), false, "centripetal");
  c.arcLengthDivisions = 400;
  return { curve: c, length: c.getLength() };
}
function traffic() {
  const group = new THREE.Group();
  const trips = [];
  const SPEED = 18; // metres a second at full speed
  const OFFSET = 1.8 * TRUCK_SCALE; // to the right of the middle of the road
  const ramp = 18; // metres to speed up and to slow down
  return {
    group,
    // send a truck for a part; at most two on the road for the same part, at most six in all
    send(kind) {
      if (trips.filter((x) => x.kind === kind).length >= 2 || trips.length >= 6) return;
      const [from, to] = TRIPS[kind];
      const pts = route(from, to);
      // at the end it turns in a loop to the left and drives back the same way
      const e = pts[pts.length - 1];
      const d = new THREE.Vector3().subVectors(e, pts[pts.length - 2]).setY(0).normalize();
      const r = new THREE.Vector3(-d.z, 0, d.x);
      const loop = [e.clone(), e.clone().addScaledVector(d, 7).addScaledVector(r, -2), e.clone().addScaledVector(d, 10).addScaledVector(r, -8), e.clone().addScaledVector(d, 6).addScaledVector(r, -14), e.clone().addScaledVector(r, -12)];
      const back = [...loop, ...pts.slice(0, -1).reverse().map((p) => p.clone().addScaledVector(r, 0))];
      const m = truck(kind);
      m.scale.setScalar(TRUCK_SCALE);
      group.add(m);
      const wheels = [];
      m.traverse((o) => o.isMesh && o.geometry.type === "CylinderGeometry" && o.geometry.parameters.radiusTop === 0.55 && wheels.push(o));
      trips.push({ kind, legs: [smoothPath(pts), smoothPath(back)], leg: 0, s: 0, wait: 0, m, wheels, yaw: null });
    },
    // the trucks near a building (for its door)
    near(id, rad) {
      const c = siteStop(id);
      return trips.some((x) => Math.hypot(x.m.position.x - c.x, x.m.position.z - c.z) < rad);
    },
    update(dt) {
      for (const x of [...trips]) {
        const path = x.legs[x.leg];
        if (x.wait > 0) {
          x.wait -= dt; // unloading
          continue;
        }
        // speed up at the start of a leg and slow down towards its end
        const left = path.length - x.s;
        const v = SPEED * Math.max(0.12, Math.min(1, x.s / ramp + 0.12, left / ramp));
        const ds = Math.min(left, v * dt);
        x.s += ds;
        for (const w of x.wheels) w.rotation.y -= ds / (0.55 * TRUCK_SCALE);
        if (x.s >= path.length - 0.01) {
          if (x.leg === 0) {
            x.leg = 1;
            x.s = 0;
            x.wait = 4;
          } else {
            group.remove(x.m);
            trips.splice(trips.indexOf(x), 1);
            continue;
          }
        }
        const u = Math.min(1, x.s / path.length);
        const p = path.curve.getPointAt(u);
        const t = path.curve.getTangentAt(u).setY(0).normalize();
        p.addScaledVector(new THREE.Vector3(-t.z, 0, t.x), OFFSET);
        p.y = heightAt(p.x, p.z) + 0.15;
        x.m.position.copy(p);
        // turn smoothly towards the way it drives
        const want = Math.atan2(-t.z, t.x);
        if (x.yaw === null) x.yaw = want;
        let dy = want - x.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        x.yaw += dy * Math.min(1, dt * 6);
        x.m.rotation.y = x.yaw;
      }
    },
  };
}

// ---------------------------------------------------------------- the whole island world, with its light
export function islandWorld(tx) {
  const world = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40000, 32, 16), skyMaterial());
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1), oceanMaterial());
  ocean.rotation.x = -Math.PI / 2;
  const pad = padAndTower();
  const town = buildings(tx);
  const palmGroup = palms();
  const port = harbour();
  const birds = gulls();
  const cars = traffic();
  world.add(sky, ocean, islandMesh(), rocks(), palmGroup, bushes(), pad.group, town.group, port.group, birds.group, cars.group);
  // smoke from the chimney of the engine works, and a quiet truck now and then even when nothing changes
  const chimney = new THREE.Vector3();
  world.updateMatrixWorld(true);
  town.byId.engines.chimney.getWorldPosition(chimney);
  chimney.y += 3.2;
  const puffTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255,255,255,0.8)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const puffs = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: "#c9c6c0", transparent: true, depthWrite: false, opacity: 0 }));
    world.add(m);
    puffs.push({ m, age: (i / 24) * 6 });
  }
  let last = null;
  let idle = 6;
  const kinds = Object.keys(TRIPS);
  // the Sun of a late afternoon: warm, low enough for long shadows
  const sun = new THREE.DirectionalLight("#ffe2bd", 3.2);
  sun.position.copy(SUN_DIR).multiplyScalar(600);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -320;
  sc.right = sc.top = 320;
  sc.near = 10;
  sc.far = 1500;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.6;
  const fill = new THREE.HemisphereLight("#c6dcf2", "#b59a6e", 1.7); // strong enough that the walls in shadow stay light
  world.add(sun, sun.target, fill);
  return {
    world,
    sky,
    ocean,
    town,
    pad,
    send: (kind) => cars.send(kind),
    setDark(v) {
      sky.material.uniforms.uDark.value = ocean.material.uniforms.uDark.value = v;
      sun.intensity = 3.2 * (1 - v * 0.5);
    },
    update(now, camera) {
      const dt = last === null ? 0 : Math.min(0.1, now - last);
      last = now;
      ocean.material.uniforms.uTime.value = now;
      cars.update(dt);
      idle -= dt;
      if (idle <= 0) {
        cars.send(kinds[Math.floor(Math.random() * kinds.length)]);
        idle = 4 + Math.random() * 5; // the island is busy: a truck sets off every few seconds
      }
      // the dish of the launch control turns slowly
      town.byId.control.dish.rotation.y = now * 0.25;
      // the door of the assembly hall rolls up while a truck is in front of it
      const door = town.byId.assembly.door;
      const want = cars.near("assembly", 30) ? 1 : 0;
      door.userData.open = (door.userData.open ?? 0) + Math.sign(want - (door.userData.open ?? 0)) * Math.min(Math.abs(want - (door.userData.open ?? 0)), dt * 0.35);
      const o = door.userData.open * 0.8;
      door.scale.y = 1 - o;
      door.position.y = 22 + 22 * o;
      // chimney smoke: soft puffs that rise, drift with the wind and fade
      for (const p of puffs) {
        p.age += dt;
        if (p.age > 6) p.age -= 6;
        const t = p.age / 6;
        p.m.position.set(chimney.x + t * 9, chimney.y + t * 14, chimney.z + t * 3);
        p.m.scale.setScalar(1.5 + t * 7);
        p.m.material.opacity = 0.55 * Math.sin(Math.PI * t) * (1 - sky.material.uniforms.uDark.value * 0.5);
      }
      // palms sway in the wind: the whole tree a little, the crown more
      for (const p of palmGroup.children) {
        const ph = p.userData.phase;
        const gust = 0.6 + 0.4 * Math.sin(now * 0.31 + ph * 0.3);
        p.rotation.z = Math.sin(now * 0.9 + ph) * 0.012 * gust;
        p.rotation.x = Math.sin(now * 0.7 + ph * 1.3) * 0.008 * gust;
        const crown = p.children[1];
        crown.rotation.z = Math.sin(now * 1.6 + ph) * 0.06 * gust;
        crown.rotation.x = Math.sin(now * 1.3 + ph * 0.7) * 0.05 * gust;
      }
      // the ship rides the swell gently
      port.ship.position.y = Math.sin(now * 0.6) * 0.25;
      port.ship.rotation.x = Math.sin(now * 0.45) * 0.012;
      // the gulls circle; they glide, and now and then flap
      for (const b of birds.birds) {
        const u = b.userData;
        const a = u.phase + now * u.speed;
        b.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(now * 0.5 + u.phase) * 3, u.cz + Math.sin(a) * u.r);
        b.rotation.y = -a + (u.speed > 0 ? 0 : Math.PI);
        b.rotation.z = (u.speed > 0 ? -1 : 1) * 0.25; // leaning into the turn
        const flapping = Math.sin(now * 0.4 + u.phase * 3) > 0.3;
        const w = flapping ? Math.sin(now * 9 + u.phase) * 0.55 : 0.12;
        u.left.rotation.z = w;
        u.right.rotation.z = -w;
      }
      ocean.material.uniforms.uCam.value.copy(camera.position);
    },
  };
}

export function fillBuildings(byId, design, metal) {
  for (const k of Object.keys(byId)) byId[k].show.clear();
  // tanks: one tank per 250 t of propellant of all stages, at least one, at most 12
  const prop = design.stages.reduce((s, x) => s + x.propT, 0);
  const tanks = Math.max(1, Math.min(12, Math.round(prop / 250)));
  for (let i = 0; i < tanks; i++) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), metal);
    t.position.set(10 + (i % 3) * 7, 4.2, -14 + Math.floor(i / 3) * 7);
    const leg = box(0.6, 1.5, 0.6, metal);
    leg.position.set(t.position.x, 0.75, t.position.z);
    byId.tanks.show.add(t, leg);
  }
  byId.tanks.show.position.z = 0;
  // assembly: a short drum for each stage, stacked
  let y = 0;
  for (const s of design.stages) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 20), new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.5 }));
    d.position.y = y + 1.5;
    y += 3.3;
    byId.assembly.show.add(d);
  }
}
// which building a change belongs to
export function changedParts(before, after) {
  if (!before) return [];
  const out = new Set();
  if (before.payloadT !== after.payloadT) out.add("payload");
  if (before.stages.length !== after.stages.length) out.add("assembly");
  after.stages.forEach((s, i) => {
    const o = before.stages[i];
    if (!o) return;
    if (o.engine !== s.engine || o.count !== s.count) out.add("engines");
    if (o.propT !== s.propT) out.add("tanks");
  });
  return [...out];
}
