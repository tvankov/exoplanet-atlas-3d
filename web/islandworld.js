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
// What the island draws, by the weight of the device (the same idea as in the Moon base): a phone starts lean, with a coarser ground, few palms and bushes and
// no shadows; what is left out can be loaded from the placeholders in the panel (lazySlots below) or through the address: ?is=shadow,plants (or ?is=all).
const IS_PHONE = Math.min(window.innerWidth, window.innerHeight) < 700;
const IS_FLAGS = new Set(((/[?&]is=([a-z,]*)/.exec(location.search) ?? [])[1] ?? "").split(","));
const IS_ON = (name) => !IS_PHONE || IS_FLAGS.has(name) || IS_FLAGS.has("all");
export const ISLAND_LEAN = { shadow: IS_ON("shadow"), plants: IS_ON("plants") };
export const ISLAND_PHONE = IS_PHONE;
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
  { id: "store", x: -92, z: -122, r: 22 },
  { id: "weather", x: 55, z: 118, r: 18 },
  // the places of the other workshops: a satellite hall in the west and a test field for the rover in the north east (the hub of the island)
  { id: "satlab", x: -165, z: -20, r: 22 },
  { id: "rovfield", x: 95, z: -85, r: 30 },
];
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// the airfield: a long tongue of flat land to the right of the usual view (towards the south east of the map), with the runway along it
export const AIR = (() => {
  const a = -0.67;
  const dir = { x: Math.cos(a), z: Math.sin(a) };
  const side = { x: -dir.z, z: dir.x }; // across the runway, towards the usual camera
  return { dir, side, from: 240, to: 760, core: 115, runFrom: 330, runTo: 700 };
})();
// where on the airfield a point is: along the runway (from the island's middle) and across it
export function airCoords(x, z) {
  return { along: x * AIR.dir.x + z * AIR.dir.z, across: x * AIR.side.x + z * AIR.side.z };
}
export const airPoint = (along, across) => ({ x: AIR.dir.x * along + AIR.side.x * across, z: AIR.dir.z * along + AIR.side.z * across });
function airDistance(x, z) {
  const { along, across } = airCoords(x, z);
  const t = Math.max(AIR.from, Math.min(AIR.to, along));
  return Math.hypot(along - t, across);
}
{
  const t = airPoint(470, 92);
  SITES.push({ id: "airport", x: t.x, z: t.z, r: 34, far: true, face: Math.atan2(-AIR.side.x, -AIR.side.z) }); // its front faces the runway
}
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
  // the tongue of the airfield: flat in its middle, with beaches round it
  const ad = airDistance(x, z) * (0.9 + 0.25 * noise(x / 60 + 9, z / 60 + 9));
  const tongue = (1 - smooth(AIR.core, AIR.core + 70, ad)) * (PAD_H + 6) - 6;
  h = Math.max(h, tongue);
  const airFlat = smooth(AIR.core, AIR.core - 25, ad);
  h = h * (1 - airFlat) + PAD_H * airFlat;
  let flat = smooth(PAD_R * 1.6, PAD_R, Math.hypot(x, z));
  for (const s of SITES) {
    if (s.flat !== false) flat = Math.max(flat, smooth(s.r * 1.7, s.r, Math.hypot(x - s.x, z - s.z)));
    // the long roads to far places are cut level through the hills
    if (s.far) {
      const len2 = s.x * s.x + s.z * s.z;
      const t = Math.max(0, Math.min(1, (x * s.x + z * s.z) / len2));
      flat = Math.max(flat, smooth(22, 9, Math.hypot(x - s.x * t, z - s.z * t)));
    }
  }
  return h * (1 - flat) + PAD_H * flat;
}
// the harbour: on the far side of the island from the usual view; its road ends a little inland from the shore
export const HARBOUR_ANGLE = 0.85 + Math.PI;
export const HARBOUR_SHORE = (() => {
  const dx = Math.cos(HARBOUR_ANGLE), dz = Math.sin(HARBOUR_ANGLE);
  let r = 150;
  while (r < 460 && heightAt(dx * r, dz * r) > 0.3) r += 2;
  SITES.push({ id: "harbour", x: dx * (r - 22), z: dz * (r - 22), r: 14, far: true, flat: false });
  return r;
})();

// how high the rocket is shown, from the share of the flight (0 to 1) and the speed reached: up to 2,500 m of the picture at orbital speed
export function shownHeight(share, dv) {
  const top = 2500 * Math.min(1.2, Math.max(0, dv) / ORBIT_MS);
  return top * share * share;
}

// the size of a stage in the picture: the height grows with the volume of its propellant, the width with its engines (a picture, not to scale)
// the size of an engine bell, the F-1 as 1 (its mouth: 3.76 m); the Merlins and the Raptor were missing, and their rockets got sizes of NaN
export const ENGINE_SIZE = { F1: 1, RS25: 0.62, RL10: 0.34, MERLIN: 0.25, MVAC: 0.88, RAPTOR: 0.35 };
const engineSize = (id) => ENGINE_SIZE[id] ?? 0.5;
export function stageSize(st) {
  const height = 3.3 * Math.cbrt(st.propT);
  const radius = Math.max(1.1, 2.3 * engineSize(st.engine) * Math.sqrt(st.count));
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
const LAND_SPAN = 1400;
const LAND_C = { x: 175, z: -100 }; // the middle of the island with its airfield
function landTexture() {
  const N = 384;
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = LAND_C.x + (i / (N - 1) - 0.5) * LAND_SPAN;
      const z = LAND_C.z + (j / (N - 1) - 0.5) * LAND_SPAN;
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
        vec2 uv = (p - vec2(${LAND_C.x.toFixed(1)}, ${LAND_C.z.toFixed(1)})) / ${LAND_SPAN.toFixed(1)} + 0.5;
        float ground = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? texture2D(uLand, uv).r * 40.0 - 20.0 : -20.0;
        // the sea floor sinks away in a circle around the island, so that the lighter water ends round and soft, not at the square edge of
        // the height picture
        // (the tongue of the airfield counts as island too)
        vec2 ad = vec2(${AIR.dir.x.toFixed(4)}, ${AIR.dir.z.toFixed(4)});
        float along = dot(p, ad);
        float airD = length(p - ad * clamp(along, ${AIR.from.toFixed(1)}, ${AIR.to.toFixed(1)}));
        ground = mix(ground, -20.0, smoothstep(230.0, 520.0, min(length(p), airD + 115.0)));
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
  const g = new THREE.PlaneGeometry(LAND_SPAN, LAND_SPAN, IS_PHONE ? 230 : 380, IS_PHONE ? 230 : 380);
  g.rotateX(-Math.PI / 2);
  g.translate(LAND_C.x, 0, LAND_C.z);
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
function rocks(max = 170) {
  const group = new THREE.Group();
  const shapes = [0, 1, 2, 3, 4].map((s) => boulderGeometry(s * 7.3));
  const mats = ["#9a8d79", "#8a7e6c", "#a89a83"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 }));
  let placed = 0;
  for (let i = 0; i < 5000 && placed < max; i++) {
    const a = hash(i, 11) * Math.PI * 2;
    const r = 120 + hash(i, 12) * 820;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    // most stand where the land meets the sea, some up on the land
    const shore = h > -2.5 && h < 2.5;
    const land = h > 6 && hash(i, 13) < 0.12;
    if ((!shore && !land) || airDistance(x, z) < AIR.core + 5) continue;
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
// the pictures of the island let go when it is closed: Safari on an iPhone counts every canvas against a small budget and frees it late, and the
// next scene (the Moon) needs that room. A canvas of size 0 is freed at once; the next visit draws them anew.
export function releaseIslandPictures() {
  for (const t of [frondTexture, hazardTexture, ...Object.values(photoCache)]) {
    const im = t?.image;
    t?.dispose?.();
    if (im instanceof HTMLCanvasElement) im.width = im.height = 0;
  }
  frondTexture = hazardTexture = null;
  for (const k of Object.keys(photoCache)) delete photoCache[k];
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
function palms(max = 110) {
  const group = new THREE.Group();
  const trunk = new THREE.MeshStandardMaterial({ color: "#8a6f52", roughness: 0.95 });
  const leaf = new THREE.MeshStandardMaterial({ map: frondPicture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, color: "#ffffff" });
  let placed = 0;
  for (let i = 0; i < 3000 && placed < max; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const r = PAD_R * 1.8 + hash(i, 2) * 720;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 1.2 || h > 28 || airDistance(x, z) < AIR.core + 5) continue;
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
function bushes(max = 190) {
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
  for (let i = 0; i < 5000 && placed < max; i++) {
    const a = hash(i, 31) * Math.PI * 2;
    const r = PAD_R * 1.6 + hash(i, 32) * 720;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 3 || h > 30 || airDistance(x, z) < AIR.core + 5) continue;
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
// the wind of the island: one direction for the vane of the weather station and for every wind sock
export const windAngle = (now) => 0.6 + Math.sin(now * 0.3) * 0.25;
// a wind sock: a red and white striped bag on a ring at the top of a pole. It points downwind, hangs a little when the wind drops and ripples
// along its length. base: where the pole stands (a Vector3 on the ground); returns { group, update(now) }
const SOCK_RED = new THREE.MeshStandardMaterial({ color: "#e23a2c", roughness: 0.75, side: THREE.DoubleSide });
const SOCK_WHITE = new THREE.MeshStandardMaterial({ color: "#f5f2ec", roughness: 0.75, side: THREE.DoubleSide });
const SOCK_STEEL = new THREE.MeshStandardMaterial({ color: "#9aa0a6", roughness: 0.4, metalness: 0.7 });
function windsock(base, height = 27) {
  const group = new THREE.Group();
  group.position.copy(base);
  group.add(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, height, 0), 0.22, SOCK_STEEL, 6));
  const head = new THREE.Group(); // turns with the wind
  head.position.y = height;
  head.scale.setScalar(1.6); // a bigger sock, so that it can be seen from far
  group.add(head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 20), SOCK_STEEL);
  ring.rotation.y = Math.PI / 2;
  head.add(ring);
  const segs = [];
  let parent = head;
  const N = 5, L = 0.95;
  for (let i = 0; i < N; i++) {
    const r0 = 0.85 - (i * 0.5) / N, r1 = 0.85 - ((i + 1) * 0.5) / N;
    const g = new THREE.CylinderGeometry(r1, r0, L, 14, 1, true);
    g.rotateZ(-Math.PI / 2);
    g.translate(L / 2, 0, 0);
    const seg = new THREE.Group();
    seg.position.x = i === 0 ? 0 : L;
    seg.add(new THREE.Mesh(g, i % 2 ? SOCK_WHITE : SOCK_RED));
    parent.add(seg);
    segs.push(seg);
    parent = seg;
  }
  return {
    group,
    update(now) {
      head.rotation.y = windAngle(now);
      const gust = 0.5 + 0.5 * Math.sin(now * 0.7 + base.x); // the wind rises and falls: the sock lifts and sinks
      segs.forEach((seg, i) => {
        seg.rotation.z = -(0.1 + 0.22 * (1 - gust)) * (i === 0 ? 1.6 : 0.8) + Math.sin(now * 3.1 - i * 0.9) * 0.05 * (i / N + 0.3);
        seg.rotation.y = Math.sin(now * 2.3 - i * 1.1) * 0.09 * (i / N + 0.3);
      });
    },
  };
}
// frees the graphics memory of a group that is thrown away: the geometries only. The materials are kept and used again, so the graphics
// card does not have to translate their shaders anew at every move of a slider (on a phone that can make the browser drop the page)
export function disposeChildren(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((m) => m.geometry?.dispose());
  }
}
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
  const steelRed = new THREE.MeshStandardMaterial({ color: "#c2463a", roughness: 0.6 });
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
    b.position.set(s.x, s.flat === false ? heightAt(s.x, s.z) : PAD_H, s.z);
    b.rotation.y = s.face ?? Math.atan2(-s.x, -s.z); // the front (+z) faces the pad (the airport's faces its runway)
    group.add(b);
    const show = new THREE.Group(); // what is built here, standing in front of the building; filled when the rocket changes
    show.position.z = s.r * 0.55;
    b.add(show);
    const label = sign(tx.buildings[s.id]);
    // (no name boards on the island: they hid the rocket)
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
  // the warehouse, where the goods of the ships and the planes are kept: a long shed with roller doors and a loading ramp
  {
    const { b } = byId.store;
    const hall = box(36, 12, 20, sheet, 3.4);
    hall.position.y = 6;
    const roof = gableRoof(36, 20, 3, new THREE.MeshStandardMaterial({ color: "#7b8288", roughness: 0.6 }), sheet);
    roof.position.y = 12;
    const ramp = box(36, 1.2, 4, stoneMat);
    ramp.position.set(0, 0.6, 12);
    b.add(hall, roof, ramp);
    plinth(b, 36, 20);
    for (const x of [-11, 0, 11]) {
      const roller = box(7, 7, 0.3, new THREE.MeshStandardMaterial({ color: "#c7cbce", map: photo("corrugated"), roughness: 0.5 }));
      roller.rotation.z = Math.PI / 2; // its ribs lie flat, like a roller door
      roller.position.set(x, 4.7, 10.1);
      b.add(roller);
    }
    // pallets and crates on the ramp
    for (let i = 0; i < 6; i++) {
      const crate = box(2 + hash(i, 81), 1.4 + hash(i, 82), 1.8, new THREE.MeshStandardMaterial({ color: ["#9b7a52", "#7d6545", "#3d6b8c"][i % 3], roughness: 0.9 }));
      crate.position.set(-15 + i * 6, 1.9, 12.5);
      b.add(crate);
    }
    byId.store.h = 17;
  }
  // the weather station: a small house, a white screen box for thermometers, a mast with cups for the wind and a vane, a rain gauge,
  // a radar dome on a tower and, now and then, a weather balloon
  {
    const { b } = byId.weather;
    const hall = box(12, 6, 9, wall);
    hall.position.y = 3;
    const roof = gableRoof(12, 9, 2.5, tiles, wall);
    roof.position.y = 6;
    b.add(hall, roof);
    plinth(b, 12, 9);
    windows(b, 12, 3.4, 4.6, 2, glass, frame);
    door(b, 6, 0.4, 0, woodDoor);
    const white = new THREE.MeshStandardMaterial({ color: "#f6f6f2", roughness: 0.6 });
    // the screen box: white slats on legs
    const screen = new THREE.Group();
    screen.position.set(-12, 0, 8);
    for (let k = 0; k < 4; k++) {
      const leg = box(0.15, 1.6, 0.15, white);
      leg.position.set(k % 2 ? 0.6 : -0.6, 0.8, k < 2 ? 0.5 : -0.5);
      screen.add(leg);
    }
    for (let k = 0; k < 6; k++) {
      const slat = box(1.6, 0.12, 1.3, white);
      slat.position.y = 1.7 + k * 0.17;
      screen.add(slat);
    }
    const lid = box(1.8, 0.12, 1.5, white);
    lid.position.y = 2.8;
    screen.add(lid);
    b.add(screen);
    // the wind mast with turning cups and a vane
    const mast = rod(new THREE.Vector3(12, 0, 6), new THREE.Vector3(12, 10, 6), 0.1, grey, 6);
    const cups = new THREE.Group();
    cups.position.set(12, 10.3, 6);
    for (let k = 0; k < 3; k++) {
      const arm = box(1.2, 0.06, 0.06, grey);
      arm.position.x = 0.6;
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), white);
      cup.rotation.z = Math.PI / 2;
      cup.position.x = 1.2;
      const a = new THREE.Group();
      a.rotation.y = (k / 3) * Math.PI * 2;
      a.add(arm, cup);
      cups.add(a);
    }
    const vane = new THREE.Group();
    vane.position.set(12, 9.2, 6);
    const tail = box(1.4, 0.5, 0.05, grey);
    tail.position.x = -0.6;
    const nose = box(0.4, 0.1, 0.1, steelRed);
    nose.position.x = 0.4;
    vane.add(tail, nose);
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 12), white);
    gauge.position.set(-8, 0.5, 12);
    // the weather radar: a white ball on a lattice tower
    const tower = new THREE.Group();
    tower.position.set(-4, 0, -10);
    for (let k = 0; k < 4; k++) tower.add(rod(new THREE.Vector3(k % 2 ? 1.6 : -1.6, 0, k < 2 ? 1.6 : -1.6), new THREE.Vector3(k % 2 ? 0.8 : -0.8, 14, k < 2 ? 0.8 : -0.8), 0.12, grey, 4));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), white);
    ball.position.y = 16;
    tower.add(ball);
    // the balloon, which rises from in front of the house and is let go again and again
    const balloon = new THREE.Group();
    const bag = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshStandardMaterial({ color: "#fbfbf7", roughness: 0.3, transparent: true, opacity: 0.95 }));
    const line = box(0.03, 4, 0.03, grey);
    line.position.y = -3.2;
    const box2 = box(0.4, 0.3, 0.3, steelRed);
    box2.position.y = -5.3;
    balloon.add(bag, line, box2);
    balloon.position.set(0, 7, 12);
    b.add(mast, cups, vane, gauge, tower, balloon);
    Object.assign(byId.weather, { cups, vane, balloon, h: 20 });
  }
  // the airport: a terminal with a control tower and a hangar beside it
  {
    const { b } = byId.airport;
    const hall = box(50, 11, 22, wall);
    hall.position.y = 5.5;
    const ledge = box(50.8, 0.7, 22.8, trimMat);
    ledge.position.y = 11;
    b.add(hall, ledge);
    plinth(b, 50, 22);
    for (const y of [3.2, 7.6]) {
      const band = box(50.05, 2.4, 22.05, glass); // two bands of windows all round
      band.position.y = y;
      b.add(band);
    }
    // a canopy over the doors on the runway side
    const canopy = box(20, 0.4, 4, trimMat);
    canopy.position.set(0, 4.2, 13);
    b.add(canopy);
    const shaft = box(5, 20, 5, wall);
    shaft.position.set(16, 21, -3);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.2, 4, 8), glass);
    cab.position.set(16, 33, -3);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.8, 0.7, 8), trimMat);
    cap.position.set(16, 35.3, -3);
    b.add(shaft, cab, cap);
    // the hangar: a round roof over a wide open front
    const hangar = new THREE.Group();
    hangar.position.set(-48, 0, -2);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 30, 24, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: "#dfe4e8", map: photo("corrugated"), roughness: 0.55, side: THREE.DoubleSide }));
    shell.rotation.x = Math.PI / 2;
    shell.rotation.z = Math.PI / 2;
    const back = new THREE.Mesh(new THREE.CircleGeometry(14, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.7, side: THREE.DoubleSide }));
    back.position.z = -15;
    hangar.add(shell, back);
    b.add(hangar);
    byId.airport.h = 37;
  }
  // the harbour office: a small house at the root of the pier
  {
    const { b } = byId.harbour;
    const hall = box(10, 5, 8, wall);
    hall.position.y = 2.5;
    const roof = gableRoof(10, 8, 2.2, tiles, wall);
    roof.position.y = 5;
    b.add(hall, roof);
    plinth(b, 10, 8);
    windows(b, 10, 3, 4.1, 2, glass, frame);
    byId.harbour.h = 10;
  }
  // the satellite workshop: a clean hall with an annex, a dish on the roof, and a small satellite on a stand in front
  {
    const { b } = byId.satlab;
    const hall = box(26, 10, 18, wall);
    hall.position.y = 5;
    plinth(b, 26, 18);
    const ledge = box(26.8, 0.6, 18.8, trimMat);
    ledge.position.y = 10;
    const annex = box(12, 7, 16, sheet, 3.4);
    annex.position.set(19, 3.5, -1);
    const roofDish = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), metal);
    roofDish.position.set(-6, 11.6, 0);
    roofDish.rotation.set(-0.9, 0.5, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2, 8), metal);
    mast.position.set(-6, 10.8, 0);
    b.add(hall, ledge, annex, mast, roofDish);
    windows(b, 26, 5, 9.1, 4, glass, frame);
    door(b, 13, 0.4, 0, woodDoor);
    const gold = new THREE.MeshStandardMaterial({ color: "#d9a93f", roughness: 0.3, metalness: 0.9 });
    const panel = new THREE.MeshStandardMaterial({ color: "#1b3a78", roughness: 0.25, metalness: 0.5 });
    const stand = box(3, 1.4, 3, grey);
    stand.position.set(0, 0.7, 15);
    const body = box(2.2, 2.2, 2.2, gold);
    body.position.set(0, 2.5, 15);
    const wingL = box(5, 0.12, 2, panel);
    wingL.position.set(-3.8, 2.5, 15);
    const wingR = box(5, 0.12, 2, panel);
    wingR.position.set(3.8, 2.5, 15);
    b.add(stand, body, wingL, wingR);
    byId.satlab.h = 15;
  }
  // the rover test field: red sand with rocks and a small rover, and a shed at its edge
  {
    const { b } = byId.rovfield;
    const sandMat = new THREE.MeshStandardMaterial({ color: "#b8683f", roughness: 1 });
    const field = new THREE.Mesh(new THREE.CircleGeometry(24, 40), sandMat);
    field.rotation.x = -Math.PI / 2;
    field.position.set(0, 0.12, 14);
    field.receiveShadow = true;
    b.add(field);
    const rockMat = new THREE.MeshStandardMaterial({ color: "#7d4a33", roughness: 1, flatShading: true });
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rocksI = new THREE.InstancedMesh(rockGeo, rockMat, 16);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 16; i++) {
      const a = hash(i, 4) * Math.PI * 2;
      const rr = 5 + hash(i, 9) * 17;
      const sc = 0.5 + hash(i, 13) * 1.3;
      q.setFromEuler(new THREE.Euler(hash(i, 2) * 3, hash(i, 5) * 3, 0));
      m4.compose(new THREE.Vector3(Math.cos(a) * rr, 0.3 * sc, 14 + Math.sin(a) * rr), q, new THREE.Vector3(sc, sc * 0.7, sc));
      rocksI.setMatrixAt(i, m4);
    }
    b.add(rocksI);
    const shed = box(12, 5, 8, wall);
    shed.position.set(0, 2.5, -4);
    const shedRoof = box(13, 0.6, 9, grey);
    shedRoof.position.set(0, 5.3, -4);
    b.add(shed, shedRoof);
    windows(b, 12, 2.8, -4 + 4.05, 2, glass, frame);
    const rover = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: "#e9e6df", roughness: 0.5, metalness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.7 });
    const body = box(3.2, 0.9, 2, white);
    body.position.y = 1.5;
    const deck = box(1.6, 0.4, 1.4, dark);
    deck.position.set(-0.4, 2.15, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 6), white);
    mast.position.set(1.0, 2.6, 0.5);
    const head = box(0.5, 0.3, 0.3, dark);
    head.position.set(1.0, 3.6, 0.5);
    rover.add(body, deck, mast, head);
    for (const x of [-1.3, 0, 1.3]) for (const z of [-1.25, 1.25]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 14), dark);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.55, z);
      rover.add(w);
    }
    rover.position.set(4, 0, 18);
    rover.rotation.y = -0.5;
    b.add(rover);
    byId.rovfield.h = 8;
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
  // it stands on the meadow, not on a road: the free place nearest to where it used to be (at least 16 m from every road and from the flat
  // ground of the buildings, on dry land); there is no pipe from it to the pad
  const free = (x, z) => heightAt(x, z) > 6 && roadDistance(x, z) > 16 && Math.hypot(x, z) > PAD_R + 14 && !SITES.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 10);
  let wx = 34, wz = -24;
  {
    let best = Infinity;
    for (let x = -120; x <= 140; x += 3) {
      for (let z = -120; z <= 140; z += 3) {
        const d = Math.hypot(x - 34, z - -24);
        if (d < best && free(x, z)) (best = d), (wx = x), (wz = z);
      }
    }
  }
  const wy = heightAt(wx, wz);
  const tankWater = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), white);
  tankWater.position.set(wx, wy + 22, wz);
  group.add(tankWater);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const foot = new THREE.Vector3(wx + Math.cos(a) * 4, wy, wz + Math.sin(a) * 4);
    group.add(rod(foot, new THREE.Vector3(wx + Math.cos(a) * 3, wy + 19, wz + Math.sin(a) * 3), 0.3, grey));
  }
  // a wind sock on the meadow in front of the pad (the camera comes from the south east)
  const socks = [];
  {
    let best = Infinity, sx = 52, sz = 34;
    for (let x = 20; x <= 110; x += 2) {
      for (let z = 10; z <= 80; z += 2) {
        const d = Math.hypot(x - 52, z - 34);
        if (d < best && free(x, z) && Math.hypot(x - wx, z - wz) > 12) (best = d), (sx = x), (sz = z);
      }
    }
    const sock = windsock(new THREE.Vector3(sx, heightAt(sx, sz), sz));
    group.add(sock.group);
    socks.push(sock);
  }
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
  return { group, socks, tower, steel, clamps, nozzles, trenchMouth: new THREE.Vector3(0, top, 21) };
}
// the service tower: four legs, cross braces in every storey, a platform with railing every 6 m, a lift shaft, swing arms to the
// rocket (the top one with a closed walkway for the crew) and a lightning rod on top
const TOWER_MATS = {};
export function buildTower(tower, steel, height, reach = 12) {
  disposeChildren(tower);
  const grey = (TOWER_MATS.grey ??= new THREE.MeshStandardMaterial({ color: "#8d9297", roughness: 0.5, metalness: 0.6 }));
  const deck = (TOWER_MATS.deck ??= new THREE.MeshStandardMaterial({ color: "#5b5f62", roughness: 0.8, metalness: 0.4 }));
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
// a ship, with its bow along +x: a container ship, a coaster with its own cranes, or a tanker
function shipModel(kind, seed) {
  const ship = new THREE.Group();
  const L = { container: 74, coaster: 52, tanker: 66 }[kind];
  const B = { container: 12, coaster: 9, tanker: 11 }[kind];
  const hullCol = { container: "#22384f", coaster: "#2f5a3a", tanker: "#5a2424" }[kind];
  const white = new THREE.MeshStandardMaterial({ color: "#f3f3ef", roughness: 0.55 });
  const glassM = new THREE.MeshStandardMaterial({ color: "#1c2733", roughness: 0.15, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: "#2a2c2e", roughness: 0.7 });
  const rail = new THREE.MeshStandardMaterial({ color: "#e8e8e2", roughness: 0.5 });
  // the hull: straight sides, a pointed, flared bow and a square stern
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2, -B / 2);
  sh.lineTo(L / 2 - 12, -B / 2);
  sh.quadraticCurveTo(L / 2, -B / 2 + 1, L / 2 + 2, 0);
  sh.quadraticCurveTo(L / 2, B / 2 - 1, L / 2 - 12, B / 2);
  sh.lineTo(-L / 2, B / 2);
  sh.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -3, 0);
  const hull = new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({ color: hullCol, roughness: 0.55 }));
  const under = box(L - 2, 1.6, B - 0.2, new THREE.MeshStandardMaterial({ color: "#a33226", roughness: 0.7 }));
  under.position.set(-2, -2.3, 0);
  const stripe = box(L - 1, 0.35, B + 0.05, white);
  stripe.position.set(-1, -1.3, 0);
  const deck = box(L - 4, 0.3, B - 0.6, new THREE.MeshStandardMaterial({ color: kind === "tanker" ? "#8a3b2e" : "#6d7a72", roughness: 0.8 }));
  deck.position.set(-2, 4.1, 0);
  ship.add(hull, under, stripe, deck);
  // railings along both sides
  for (const z of [-B / 2 + 0.3, B / 2 - 0.3]) {
    const r1 = box(L - 6, 0.08, 0.08, rail);
    r1.position.set(-3, 5.2, z);
    ship.add(r1);
    for (let x = -L / 2 + 2; x < L / 2 - 10; x += 3) {
      const post = box(0.08, 1, 0.08, rail);
      post.position.set(x, 4.7, z);
      ship.add(post);
    }
  }
  // the house at the stern: three decks with windows, the bridge with its wings on top, a funnel, a mast with a turning radar
  const hx = -L / 2 + 6;
  for (let k = 0; k < 3; k++) {
    const level = box(8 - k * 0.6, 2.6, B - 1.6 - k * 0.4, white);
    level.position.set(hx, 5.6 + k * 2.7, 0);
    const win = box(8.05 - k * 0.6, 0.8, B - 1.55 - k * 0.4, glassM);
    win.position.set(hx, 5.9 + k * 2.7, 0);
    ship.add(level, win);
  }
  const bridge = box(5, 2.4, B + 2, white);
  bridge.position.set(hx + 1, 13.3, 0);
  const bridgeWin = box(5.05, 0.9, B + 2.05, glassM);
  bridgeWin.position.set(hx + 1, 13.7, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 5, 14), white);
  funnel.position.set(hx - 3, 15.5, 0);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.2, 14), new THREE.MeshStandardMaterial({ color: ["#c43a2a", "#2f6fb0", "#e3b51c"][seed % 3] }));
  band.position.set(hx - 3, 16.6, 0);
  const mast = box(0.3, 5, 0.3, white);
  mast.position.set(hx + 1, 17, 0);
  const radar = box(0.2, 0.2, 3, dark);
  radar.position.set(hx + 1, 19.3, 0);
  ship.add(bridge, bridgeWin, funnel, band, mast, radar);
  // lifeboats, orange, on both sides of the house
  for (const z of [-B / 2 + 0.6, B / 2 - 0.6]) {
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 3, 4, 10), new THREE.MeshStandardMaterial({ color: "#ee7a1f", roughness: 0.6 }));
    boat.rotation.z = Math.PI / 2;
    boat.position.set(hx + 0.5, 9.6, z);
    ship.add(boat);
  }
  // a mast at the bow
  const fore = box(0.3, 6, 0.3, white);
  fore.position.set(L / 2 - 6, 7, 0);
  ship.add(fore);
  // the load
  if (kind === "container") {
    const cols = ["#b8442f", "#2f6fb0", "#d9a21e", "#3f7d4b", "#8a8f94", "#f1f1ec", "#6b3f7d"];
    for (let x = hx + 7; x < L / 2 - 12; x += 6.4)
      for (let z = -B / 2 + 1.8; z <= B / 2 - 1.8; z += 2.6) {
        const n = 1 + Math.floor(hash(x * 3 + z, seed) * 3);
        for (let k = 0; k < n; k++) {
          const c = box(6, 2.5, 2.4, new THREE.MeshStandardMaterial({ color: cols[Math.floor(hash(x + k * 7, z + seed) * cols.length)], map: photo("corrugated"), roughness: 0.6 }), 1.2);
          c.position.set(x, 5.5 + k * 2.6, z);
          ship.add(c);
        }
      }
  } else if (kind === "coaster") {
    const yellow = new THREE.MeshStandardMaterial({ color: "#e3b51c", roughness: 0.5 });
    for (const x of [-4, 14]) {
      const post = box(1.2, 9, 1.2, yellow);
      post.position.set(x, 8.6, 0);
      const boom = rod(new THREE.Vector3(x, 12, 0), new THREE.Vector3(x + 12, 7, 0), 0.25, yellow, 6);
      ship.add(post, boom);
    }
    for (let i = 0; i < 8; i++) {
      const crate = box(2.6, 1.8, 2.2, new THREE.MeshStandardMaterial({ color: ["#9b7a52", "#7d6545", "#3d6b8c"][i % 3], roughness: 0.9 }));
      crate.position.set(-8 + (i % 4) * 7, 5.2, i < 4 ? -2 : 2);
      ship.add(crate);
    }
  } else {
    const pipeM = new THREE.MeshStandardMaterial({ color: "#c9c9c2", roughness: 0.4, metalness: 0.5 });
    for (const z of [-1.5, 0, 1.5]) ship.add(rod(new THREE.Vector3(hx + 6, 5, z), new THREE.Vector3(L / 2 - 8, 5, z), 0.3, pipeM, 8));
    const walk = box(L - 20, 0.2, 1.2, pipeM);
    walk.position.set(4, 6.8, 0);
    const manifold = box(2, 2, B - 2, pipeM);
    manifold.position.set(4, 5.6, 0);
    ship.add(walk, manifold);
  }
  ship.userData = { radar, L, B };
  return shadows(ship, true, false);
}
// the harbour: a long pier with bollards and a crane, two berths, two ships that come, unload and go, and a tanker at anchor
function harbour() {
  const group = new THREE.Group();
  const dx = Math.cos(HARBOUR_ANGLE), dz = Math.sin(HARBOUR_ANGLE);
  const shore = HARBOUR_SHORE;
  const wood = new THREE.MeshStandardMaterial({ color: "#8b6b4a", roughness: 0.9 });
  const concrete = untile(new THREE.MeshStandardMaterial({ color: "#bdb9ae", map: photo("plaster"), roughness: 0.95 }));
  const steel = new THREE.MeshStandardMaterial({ color: "#d9a21e", roughness: 0.6, metalness: 0.3 });
  const pier = new THREE.Group();
  pier.position.set(dx * (shore - 10), 0, dz * (shore - 10));
  pier.rotation.y = -HARBOUR_ANGLE; // its +x points out to sea
  group.add(pier);
  const LEN = 95;
  const deck = box(LEN, 1, 12, concrete);
  deck.position.set(LEN / 2, 1.6, 0);
  pier.add(deck);
  for (let x = 4; x < LEN; x += 8) for (const z of [-5.2, 5.2]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8, 8), wood);
    pile.position.set(x, -2.5, z);
    pier.add(pile);
  }
  for (let x = 10; x < LEN; x += 12) for (const z of [-5.4, 5.4]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 8), new THREE.MeshStandardMaterial({ color: "#2b2b2b" }));
    b.position.set(x, 2.5, z);
    pier.add(b);
  }
  // the crane on rails along the middle of the pier; its jib turns towards a ship while one lies there
  const crane = new THREE.Group();
  crane.position.set(LEN - 30, 2.1, 0);
  const mast = box(1.6, 24, 1.6, steel);
  mast.position.y = 12;
  const jibPivot = new THREE.Group();
  jibPivot.position.y = 23.5;
  const jib = box(1, 1, 22, steel);
  jib.position.z = 9;
  const counter = box(2.4, 2, 3, new THREE.MeshStandardMaterial({ color: "#555" }));
  counter.position.z = -4;
  const cable = box(0.08, 12, 0.08, new THREE.MeshStandardMaterial({ color: "#333" }));
  cable.position.set(0, -6, 18);
  const hook = box(2.4, 1.6, 2, new THREE.MeshStandardMaterial({ color: "#9b7a52", roughness: 0.9 }));
  hook.position.set(0, -12.5, 18);
  jibPivot.add(jib, counter, cable, hook);
  crane.add(mast, jibPivot);
  pier.add(crane);
  // a few containers waiting on the pier
  const cols = ["#b8442f", "#2f6fb0", "#d9a21e", "#3f7d4b"];
  for (let i = 0; i < 5; i++) {
    const c = box(6, 2.5, 2.4, new THREE.MeshStandardMaterial({ color: cols[i % 4], map: photo("corrugated"), roughness: 0.6 }), 1.2);
    c.position.set(14 + i * 7, 3.4, i % 2 ? -2.5 : 2.5);
    pier.add(c);
  }
  // the ships; their paths are in the pier's frame: +x out to sea, the berths on both sides
  const berthX = LEN / 2 + 6;
  const ships = [
    { m: shipModel("container", 1), lane: 1, offset: 0 },
    { m: shipModel("coaster", 2), lane: -1, offset: 85 },
  ];
  for (const sh of ships) {
    const z = sh.lane * (6 + sh.m.userData.B / 2 + 1.5);
    const V = (x, zz) => new THREE.Vector3(x, 0, zz);
    sh.berth = V(berthX, z);
    sh.approach = new THREE.CatmullRomCurve3([V(1600, z + sh.lane * 420), V(700, z + sh.lane * 120), V(300, z + sh.lane * 15), V(berthX + 40, z), sh.berth], false, "centripetal");
    sh.leave = new THREE.CatmullRomCurve3([V(260, z), V(200, z + sh.lane * 55), V(250, z + sh.lane * 130), V(450, z + sh.lane * 170), V(1600, z + sh.lane * 420)], false, "centripetal");
    sh.z = z;
    pier.add(sh.m);
  }
  const anchored = shipModel("tanker", 3);
  anchored.scale.setScalar(2); // the ship at anchor far out: twice as big, it was too small against the island
  anchored.position.set(430, 0, -190);
  pier.add(anchored);
  shadows(group);
  const T = { approach: 55, dock: 32, reverse: 24, leave: 45, away: 14 };
  const period = T.approach + T.dock + T.reverse + T.leave + T.away;
  const place = (sh, p, heading, now) => {
    sh.m.position.set(p.x, Math.sin(now * 0.6 + sh.offset) * 0.25, p.z);
    sh.m.rotation.set(Math.sin(now * 0.45 + sh.offset) * 0.012, heading, 0);
  };
  const yawOf = (t) => Math.atan2(-t.z, t.x);
  return {
    group,
    update(now) {
      let docked = 0;
      for (const sh of ships) {
        let t = (now + sh.offset) % period;
        sh.m.visible = true;
        sh.m.userData.radar.rotation.y = now * 1.5;
        if (t < T.approach) {
          const u = 1 - (1 - t / T.approach) ** 2; // slowing down to the berth
          place(sh, sh.approach.getPointAt(u), yawOf(sh.approach.getTangentAt(u)), now);
          continue;
        }
        t -= T.approach;
        if (t < T.dock) {
          place(sh, sh.berth, Math.PI, now);
          docked = sh.lane;
          continue;
        }
        t -= T.dock;
        if (t < T.reverse) {
          const u = smooth(0, 1, t / T.reverse);
          place(sh, new THREE.Vector3(sh.berth.x + (260 - sh.berth.x) * u, 0, sh.z), Math.PI, now); // backing out, bow still to the shore
          continue;
        }
        t -= T.reverse;
        if (t < T.leave) {
          const u = (t / T.leave) ** 2; // speeding up out to sea
          place(sh, sh.leave.getPointAt(u), yawOf(sh.leave.getTangentAt(u)), now);
          continue;
        }
        sh.m.visible = false; // over the horizon
      }
      // the crane turns its jib over the ship that lies at the pier, and back
      const want = docked ? (docked > 0 ? 0 : Math.PI) + Math.sin(now * 0.35) * 0.5 : Math.PI / 2;
      jibPivot.rotation.y += (want - jibPivot.rotation.y) * 0.02;
      hook.position.y = -12.5 + Math.sin(now * 0.7) * 3;
      cable.scale.y = (12 - Math.sin(now * 0.7) * 3) / 12;
      cable.position.y = -6 + Math.sin(now * 0.7) * 1.5;
      anchored.rotation.y = 0.4 + Math.sin(now * 0.02) * 0.3;
      anchored.position.y = Math.sin(now * 0.5) * 0.2;
      anchored.userData.radar.rotation.y = now * 1.2;
    },
  };
}
// ---------------------------------------------------------------- the airfield: runway, apron, and two planes that land and take off
function runwayPicture() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#3d3f41";
  g.fillRect(0, 0, 2048, 160);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${hash(i, 91) < 0.5 ? "255,255,255" : "0,0,0"},${0.03 + hash(i, 92) * 0.05})`;
    g.fillRect(hash(i, 93) * 2048, hash(i, 94) * 160, 2 + hash(i, 95) * 6, 1 + hash(i, 96) * 3);
  }
  g.fillStyle = "#f2f2ee";
  g.fillRect(0, 6, 2048, 4); // the edge lines
  g.fillRect(0, 150, 2048, 4);
  for (let x = 160; x < 1890; x += 60) g.fillRect(x, 78, 32, 4); // the centre line
  for (const x0 of [12, 2048 - 72]) for (let y = 20; y < 140; y += 14) g.fillRect(x0, y, 60, 8); // the thresholds
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const W = (along, across, h = 0) => {
  const p = airPoint(along, across);
  return new THREE.Vector3(p.x, PAD_H + h, p.z);
};
function smallPlane() {
  const m = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#f5f5f2", roughness: 0.4 });
  const red = new THREE.MeshStandardMaterial({ color: "#c43a2a", roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2a35", roughness: 0.1, metalness: 0.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 6.5, 6, 12), white);
  body.rotation.z = Math.PI / 2;
  body.position.y = 1.9;
  const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.77, 5.5, 4, 12), red);
  stripe.rotation.z = Math.PI / 2;
  stripe.scale.set(1, 1, 0.3);
  stripe.position.set(-0.5, 1.75, 0);
  const windscreen = box(1.2, 0.6, 1.3, glass);
  windscreen.position.set(1.4, 2.6, 0);
  const wing = box(1.7, 0.16, 11, white);
  wing.position.set(0.8, 2.75, 0);
  const fin = box(1.6, 1.8, 0.12, red);
  fin.position.set(-3.6, 2.9, 0);
  const tail = box(1.2, 0.1, 3.6, white);
  tail.position.set(-3.7, 2.1, 0);
  const prop = new THREE.Group();
  prop.position.set(4.25, 1.9, 0);
  prop.add(box(0.08, 2.2, 0.2, dark));
  m.add(body, stripe, windscreen, wing, fin, tail, prop);
  for (const [x, z] of [[2.6, 0], [-0.2, -1.2], [-0.2, 1.2]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 10), dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.3, z);
    m.add(w, rod(new THREE.Vector3(x, 0.3, z), new THREE.Vector3(x * 0.8, 1.4, z * 0.5), 0.06, dark, 4));
  }
  m.userData.props = [prop];
  m.scale.setScalar(3);
  return shadows(m, true, false);
}
function cargoPlane() {
  const m = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: "#d9dde0", roughness: 0.45 });
  const blue = new THREE.MeshStandardMaterial({ color: "#2f5f9a", roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2a35", roughness: 0.1, metalness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 24, 20), grey);
  body.rotation.z = Math.PI / 2;
  body.position.y = 3.6;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), grey);
  nose.rotation.z = -Math.PI / 2;
  nose.scale.set(1, 1.5, 1);
  nose.position.set(12, 3.6, 0);
  const cockpit = box(1.6, 0.8, 2.6, glass);
  cockpit.position.set(13.2, 4.9, 0);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 9, 20), grey);
  tailCone.rotation.z = Math.PI / 2;
  tailCone.position.set(-16.5, 4.4, 0);
  const stripe = box(30, 0.6, 4.5, blue);
  stripe.position.set(-1, 3.3, 0);
  const wing = box(4.2, 0.4, 40, grey);
  wing.position.set(1, 5.9, 0);
  const fin = box(4, 7, 0.3, blue);
  fin.position.set(-19.5, 8.6, 0);
  const tail = box(3, 0.3, 14, grey);
  tail.position.set(-20.2, 12, 0);
  m.add(body, nose, cockpit, tailCone, stripe, wing, fin, tail);
  const props = [];
  for (const z of [-13, -6.5, 6.5, 13]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 4.5, 14), grey);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(2.6, 5.2, z);
    const prop = new THREE.Group();
    prop.position.set(5, 5.2, z);
    for (let k = 0; k < 4; k++) {
      const blade = box(0.1, 2.2, 0.35, dark);
      blade.position.y = 1.1;
      const bp = new THREE.Group();
      bp.rotation.x = (k / 4) * Math.PI * 2;
      bp.add(blade);
      prop.add(bp);
    }
    m.add(pod, prop);
    props.push(prop);
  }
  for (const [x, z] of [[10, 0], [-1, -2.4], [-1, 2.4], [-4, -2.4], [-4, 2.4]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 12), dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.6, z);
    m.add(w);
  }
  m.userData.props = props;
  m.scale.setScalar(1.8);
  return shadows(m, true, false);
}
function airfield() {
  const group = new THREE.Group();
  const yawAir = -Math.atan2(AIR.dir.z, AIR.dir.x);
  const runLen = AIR.runTo - AIR.runFrom;
  const rg = new THREE.PlaneGeometry(runLen, 40);
  rg.rotateX(-Math.PI / 2);
  const runway = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: runwayPicture(), roughness: 0.85 }));
  const mid = W((AIR.runFrom + AIR.runTo) / 2, 0, 0.12);
  runway.position.copy(mid);
  runway.rotation.y = yawAir;
  runway.receiveShadow = true;
  const concrete = untile(new THREE.MeshStandardMaterial({ color: "#c4c1b8", map: photo("plaster"), roughness: 0.95 }));
  const ag = new THREE.PlaneGeometry(170, 56);
  ag.rotateX(-Math.PI / 2);
  const uv = ag.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 170 / 8, uv.getY(i) * 56 / 8);
  const apron = new THREE.Mesh(ag, concrete);
  apron.position.copy(W(500, 48, 0.1));
  apron.rotation.y = yawAir;
  apron.receiveShadow = true;
  const tg = new THREE.PlaneGeometry(20, 24);
  tg.rotateX(-Math.PI / 2);
  const taxi = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: "#46484a", roughness: 0.9 }));
  taxi.position.copy(W(470, 18, 0.11));
  taxi.rotation.y = yawAir;
  group.add(runway, apron, taxi);
  // a wind sock and runway lights
  const airSock = windsock(W(360, -26, 0), 24);
  group.add(airSock.group);
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#fff2c8", emissiveIntensity: 0.8 });
  for (let a = AIR.runFrom; a <= AIR.runTo; a += 30)
    for (const c of [-21.5, 21.5]) {
      const l = box(0.5, 0.5, 0.5, lamp);
      l.position.copy(W(a, c, 0.35));
      group.add(l);
    }
  // the flight of a plane, step by step: each step is a curve and a time, and how it speeds up or slows down
  const curve = (pts) => new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const program = (park) => [
    { c: curve([W(2000, 0, 190), W(1300, 0, 90), W(850, 0, 20), W(680, 0, 0)]), d: 30, e: "lin" }, // approach and touch down
    { c: curve([W(680, 0, 0), W(560, 0, 0), W(480, 0, 0)]), d: 10, e: "out" }, // braking on the runway
    { c: curve([W(480, 0, 0), W(472, 9, 0), W(482, 26, 0), W(park, 40, 0)]), d: 12, e: "inout" }, // taxi to the apron
    { c: null, d: 25 }, // parked, unloading
    { c: curve([W(park, 40, 0), W(park - 25, 42, 0), W(400, 34, 0), W(350, 18, 0), W(346, 6, 0), W(365, 0, 0)]), d: 20, e: "inout" }, // taxi out and turn onto the runway
    { c: curve([W(365, 0, 0), W(470, 0, 0), W(580, 0, 1), W(800, 0, 45), W(1300, 0, 170), W(2100, 0, 330)]), d: 26, e: "in" }, // take off and climb out
    { c: null, d: 14, away: true },
  ];
  const planes = [
    { m: smallPlane(), prog: program(462), offset: 0 },
    { m: cargoPlane(), prog: program(545), offset: 45 },
  ];
  let period = 0;
  for (const st of planes[0].prog) period += st.d;
  for (const p of planes) {
    p.m.rotation.order = "YZX";
    group.add(p.m);
  }
  const ease = { lin: (t) => t, out: (t) => 1 - (1 - t) ** 2, in: (t) => t * t, inout: (t) => smooth(0, 1, t) };
  return {
    group,
    update(now) {
      airSock.update(now);
      for (const p of planes) {
        let t = (now + p.offset) % period;
        let i = 0;
        while (t >= p.prog[i].d) {
          t -= p.prog[i].d;
          i++;
        }
        const st = p.prog[i];
        p.m.visible = !st.away;
        if (st.c) for (const pr of p.m.userData.props) pr.rotation.x = now * 40;
        if (!st.c) continue; // parked: it stays where the taxi ended
        const u = ease[st.e](t / st.d);
        const pos = st.c.getPointAt(u);
        const tan = st.c.getTangentAt(u);
        p.m.position.copy(pos);
        p.m.rotation.y = Math.atan2(-tan.z, tan.x);
        p.m.rotation.z = Math.atan2(tan.y, Math.hypot(tan.x, tan.z)) * (i === 0 ? 0.5 : 1); // nose up in the climb, a little down on the approach
      }
    },
  };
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
  const paint = { engines: "#d8642a", tanks: "#f2f2ee", payload: "#2f6fb0", assembly: "#e3b51c", sea: "#3f7d4b", air: "#f4f4f0", weather: "#ffffff" }[kind];
  const body = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#232527", roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2a35", roughness: 0.1, metalness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: "#a9adb2", roughness: 0.35, metalness: 0.7 });
  // the truck points along +x: the cab in front, the load behind
  const long = kind === "assembly" ? 16 : kind === "sea" ? 12 : kind === "weather" ? 5.5 : 9;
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
  } else if (kind === "sea") {
    const c = box(8, 2.6, 2.4, new THREE.MeshStandardMaterial({ color: ["#b8442f", "#2f6fb0", "#d9a21e"][Math.floor(Math.random() * 3)], map: photo("corrugated"), roughness: 0.6 }), 1.2);
    c.position.set(back - 0.4, 2.6, 0);
    t.add(c);
  } else if (kind === "air") {
    const c = box(6, 2.8, 2.4, new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.5 }));
    c.position.set(back, 2.7, 0);
    const s2 = box(6.05, 0.5, 2.45, new THREE.MeshStandardMaterial({ color: "#2f5f9a" }));
    s2.position.set(back, 2.3, 0);
    t.add(c, s2);
  } else if (kind === "weather") {
    const c = box(3, 1.8, 2.3, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }));
    c.position.set(-1, 2.2, 0);
    const s2 = box(3.05, 0.35, 2.35, new THREE.MeshStandardMaterial({ color: "#d8642a" }));
    s2.position.set(-1, 1.9, 0);
    t.add(c, s2);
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
const TRIPS = {
  engines: ["engines", "assembly"],
  tanks: ["tanks", "pad"],
  payload: ["payload", "assembly"],
  assembly: ["assembly", "pad"],
  sea: ["harbour", "store"], // goods from the ships to the warehouse
  air: ["airport", "store"], // freight from the planes to the warehouse
  weather: ["store", "weather"], // a small van to the weather station
};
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
  let hurried = false; // at a launch: the trucks hurry into their buildings and no new one sets off
  return {
    group,
    hurry(on) {
      hurried = on;
    },
    // send a truck for a part; at most two on the road for the same part, at most six in all
    send(kind) {
      if (hurried || trips.filter((x) => x.kind === kind).length >= 2 || trips.length >= 6) return;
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
      // a very simple body for each truck: a circle on the ground. A truck brakes when another one is in front of it in its lane, and
      // waits while it is close; two that block each other let the older one go first, and after a few seconds a waiting one drives on.
      const forward = (x) => new THREE.Vector3(Math.cos(x.m.rotation.y), 0, -Math.sin(x.m.rotation.y));
      const blockedBy = (x, y) => {
        const d = new THREE.Vector3().subVectors(y.m.position, x.m.position).setY(0);
        const f = forward(x);
        const ahead = d.dot(f);
        const lateral = Math.abs(d.x * f.z - d.z * f.x);
        return ahead > 0 && lateral < 5 ? ahead : Infinity;
      };
      for (const x of trips) {
        x.gap = Infinity;
        for (const y of trips) if (y !== x && y.m.parent) x.gap = Math.min(x.gap, blockedBy(x, y));
      }
      for (const x of [...trips]) {
        const path = x.legs[x.leg];
        if (x.wait > 0 && hurried) {
          // one that is unloading goes into the building at once
          group.remove(x.m);
          x.m.traverse((o) => o.geometry?.dispose());
          trips.splice(trips.indexOf(x), 1);
          continue;
        }
        if (x.wait > 0) {
          x.wait -= dt; // unloading
          continue;
        }
        // speed up at the start of a leg and slow down towards its end, and for a truck ahead
        const left = path.length - x.s;
        const BODY = 11 * TRUCK_SCALE; // the length of a truck (about 9 to 16 of its own units) and a little room
        let brake = x.gap < Infinity ? smooth(BODY * 1.1, BODY * 2.6, x.gap) : 1;
        if (brake < 0.05) {
          x.stuck = (x.stuck ?? 0) + dt;
          if (x.stuck > 4) brake = 0.3; // not for ever: it edges on (two waiting at a crossing would wait for each other)
        } else x.stuck = 0;
        const v = SPEED * (hurried ? 3.2 : 1) * brake * Math.max(0.12, Math.min(1, x.s / ramp + 0.12, left / ramp));
        const ds = Math.min(left, v * dt);
        if (ds <= 0) continue;
        x.s += ds;
        for (const w of x.wheels) w.rotation.y -= ds / (0.55 * TRUCK_SCALE);
        if (x.s >= path.length - 0.01) {
          if (x.leg === 0 && !hurried) {
            x.leg = 1;
            x.s = 0;
            x.wait = 4;
          } else {
            group.remove(x.m);
            x.m.traverse((o) => o.geometry?.dispose()); // its memory too, not only its place in the scene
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
        // hurrying: it shrinks away through the door of the building it is driving to
        x.m.scale.setScalar(TRUCK_SCALE * (hurried ? Math.max(0.05, Math.min(1, (path.length - x.s) / 7)) : 1));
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
  let palmGroup = palms(ISLAND_LEAN.plants ? 110 : 22);
  // the island is lean: no harbour with ships, no airfield with planes, no trucks (they cost memory, and a phone closed the page). The two buildings
  // that belonged to them are hidden too; the functions that draw them stay in the file.
  town.byId.airport.b.visible = false;
  town.byId.harbour.b.visible = false;
  const birds = gulls();
  const cars = { group: new THREE.Group(), send() {}, hurry() {}, update() {}, near: () => false };
  let rockGroup = rocks(ISLAND_LEAN.plants ? 170 : 40);
  let bushGroup = bushes(ISLAND_LEAN.plants ? 190 : 36);
  world.add(sky, ocean, islandMesh(), rockGroup, palmGroup, bushGroup, pad.group, town.group, birds.group);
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
  let idle = 13;
  const kinds = Object.keys(TRIPS);
  // the Sun of a late afternoon: warm, low enough for long shadows
  const sun = new THREE.DirectionalLight("#ffe2bd", 3.2);
  sun.position.copy(SUN_DIR).multiplyScalar(600);
  sun.castShadow = ISLAND_LEAN.shadow;
  const smallShadow = Math.min(window.innerWidth, window.innerHeight) < 700 ? 1024 : 2048; // (a phone: a quarter of the memory)
  sun.shadow.mapSize.set(smallShadow, smallShadow);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -420;
  sc.right = sc.top = 420;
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
    // the parts a phone loads on demand (see lazySlots): the shadows of the Sun, and the full growth of palms, bushes and rocks
    shadow(on, renderer) {
      ISLAND_LEAN.shadow = on;
      sun.castShadow = on;
      if (renderer) renderer.shadowMap.enabled = on;
      if (!on && sun.shadow.map) (sun.shadow.map.dispose(), (sun.shadow.map = null));
      world.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.needsUpdate = true;
      });
    },
    plants(on) {
      ISLAND_LEAN.plants = on;
      for (const g of [palmGroup, rockGroup, bushGroup]) (world.remove(g), disposeChildren(g));
      palmGroup = palms(on ? 110 : 22);
      rockGroup = rocks(on ? 170 : 40);
      bushGroup = bushes(on ? 190 : 36);
      world.add(rockGroup, palmGroup, bushGroup);
    },
    send: (kind) => cars.send(kind),
    hurry: (on) => cars.hurry(on),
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
        idle = 13 + Math.random() * 7; // a truck sets off every 13 to 20 seconds (not too busy)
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
      // the weather station: the cups turn in the wind, the vane swings, and a balloon rises every minute
      const wx = town.byId.weather;
      wx.cups.rotation.y = now * 6;
      wx.vane.rotation.y = windAngle(now);
      for (const sk of pad.socks) sk.update(now);
      const bt = (now % 60) / 60;
      wx.balloon.position.y = 7 + bt * bt * 420;
      wx.balloon.position.x = bt * 60;
      wx.balloon.visible = bt < 0.95;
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
  for (const k of Object.keys(byId)) disposeChildren(byId[k].show);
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
    const d = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 20), (TOWER_MATS.drum ??= new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.5 })));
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

// ---------------------------------------------------------------- the placeholders for what a phone loads later
const LAZY_TEXT = {
  en: { head: "Extras for a strong device", name: { shadow: "Shadows", plants: "Full growth" }, on: "on · tap to switch off", off: "tap to load", busy: "loading …" },
  de: { head: "Extras für ein starkes Gerät", name: { shadow: "Schatten", plants: "Voller Bewuchs" }, on: "an · tippen zum Ausschalten", off: "tippen zum Nachladen", busy: "lädt …" },
  ja: { head: "高性能な端末向けの追加機能", name: { shadow: "影", plants: "豊かな緑" }, on: "オン · タップでオフ", off: "タップして読み込み", busy: "読み込み中 …" },
  bg: { head: "Допълнения за мощно устройство", name: { shadow: "Сенки", plants: "Пълна растителност" }, on: "включено · докосни за изключване", off: "докосни за зареждане", busy: "зарежда …" },
};
const LAZY_ICON = { shadow: "🌓", plants: "🌴" };
// a box of hologram placeholders (styles .mb-gfx in style.css); null on a computer, where everything is on from the start
export function lazySlots(lang, isle, renderer) {
  if (!IS_PHONE) return null;
  const G = LAZY_TEXT[lang] ?? LAZY_TEXT.en;
  const box = document.createElement("div");
  box.className = "mb-gfx";
  const head = document.createElement("p");
  head.className = "mb-gfx-head";
  head.textContent = G.head;
  box.append(head);
  const run = { shadow: (on) => isle.shadow(on, renderer), plants: (on) => isle.plants(on) };
  for (const key of ["shadow", "plants"]) {
    const b = document.createElement("button");
    b.type = "button";
    const paint = () => {
      b.className = "mb-gfx-slot " + (ISLAND_LEAN[key] ? "on" : "off");
      b.innerHTML = `<span class="ic"></span><b></b><small></small>`;
      b.querySelector(".ic").textContent = LAZY_ICON[key];
      b.querySelector("b").textContent = G.name[key];
      b.querySelector("small").textContent = ISLAND_LEAN[key] ? G.on : G.off;
    };
    paint();
    b.addEventListener("click", () => {
      if (b.classList.contains("busy")) return;
      const turnOn = !ISLAND_LEAN[key];
      b.className = "mb-gfx-slot busy";
      b.querySelector("small").textContent = G.busy;
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => (run[key](turnOn), paint()), 60)));
    });
    box.append(b);
  }
  return box;
}
