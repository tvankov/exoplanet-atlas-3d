// Five places to walk about in while something huge goes on: the wall of fire on Io, the waves in Saturn's rings seen from little Daphnis,
// the geysers of Enceladus. (The glowing ice of Europa and the dust devil of Mars are in wonder.js.)
import { shared } from "../freemodel.js";
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, crease, sunLight, stars, sunDisc, mirror, glow } from "./kit.js";
import { rings, swarm } from "./space.js";
import { sounds, flare } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { LAID, nearTiles, nearNet, softTile, RIFT } from "./nearground.js";
import { cloudTile, gasBank, puffs, shards, hoppers, lander } from "./iofx.js";

// ---- shared
// value noise on the ground, reckoned for every pixel: no picture is laid, so nothing can repeat
let cellMap = null;
export const cellTexture = () => {
  if (cellMap) return cellMap;
  const N = 1024, C = 28, random = rand(4711), at = Float32Array.from({ length: C * C * 3 }, random), out = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N) * C, y = (j / N) * C, cx = Math.floor(x), cy = Math.floor(y);
    let one = 9, two = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = (((cy + b + C) % C) * C + ((cx + a + C) % C)) * 3, d = (cx + a + 0.1 + 0.8 * at[k] - x) ** 2 + (cy + b + 0.1 + 0.8 * at[k + 1] - y) ** 2;
      if (d < one) (two = one), (one = d), (id = at[k + 2]); else if (d < two) two = d;
    }
    one = Math.sqrt(one), out.set([Math.min(255, one * 255), Math.min(255, ((Math.sqrt(two) - one) / 0.6) * 255), id * 255, 255], (j * N + i) * 4);
  }
  cellMap = shared(new THREE.DataTexture(out, N, N));
  cellMap.wrapS = cellMap.wrapT = THREE.RepeatWrapping, cellMap.magFilter = THREE.LinearFilter, cellMap.minFilter = THREE.LinearMipmapLinearFilter;
  cellMap.generateMipmaps = true, cellMap.anisotropy = 8, cellMap.needsUpdate = true;
  return cellMap;
};
export const GROUND = `uniform sampler2D uGrain, uCells;
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uGrain, (i + f + 0.5) / 256.0, 0.0).r; }
  float many2(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * soft2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; a *= 0.5; } return v / 0.9375; }
  vec3 own3(vec2 i) { vec2 h = texelFetch(uGrain, ivec2(i) & 255, 0).rg; return vec3(h, fract(h.x * 7.0 + h.y * 13.0)); }
  // cells: x the way to the nearest centre, y how far the joint to the next cell is, z the cell's own number (28 x 28 cells, always bent by noise before they are laid)
  vec3 cells2(vec2 p) { return texture2D(uCells, p / 28.0).xyz * vec3(1.0, 0.6, 1.0); }
  float bowls(vec2 p, float cell, float want) { p = mat2(0.86, -0.51, 0.51, 0.86) * p / cell; vec3 h = own3(floor(p)); if (h.z > want) return 0.0;
    float r = 0.1 + 0.17 * h.x * h.y, d = length(fract(p) - 0.32 - 0.36 * h.xy) / r, age = 0.35 + 0.65 * fract(h.z * 57.0);
    return cell * r * age * (0.42 * (d * d - 1.0) * step(d, 1.0) + 0.16 * exp(-pow((d - 1.0) * 3.2, 2.0))); }`;

// what lies between the points of the net. land: GLSL float land(vec2 p), in metres; tone: statements that change `c` (p, far, flatland are known);
// ember: statements that add to `e`, light the ground gives off by itself
export function relief(mesh, { land = "float land(vec2 p) { return 0.0; }", tone = "", ember = "", uniforms = {}, strength = 1.4, start = 1.5 }) {
  const before = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    Object.assign(shader.uniforms, { uGrain: { value: filmNoise() }, uCells: { value: cellTexture() } }, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${GROUND}\n${land}\nvoid main() {`)
      .replace("#include <roughnessmap_fragment>", `float far = length(vViewPosition), flatland = smoothstep(0.5, 0.85, abs(lie.y)); vec2 p = vLand.xz;
        { vec3 c = diffuseColor.rgb; ${tone} diffuseColor.rgb = c; }
        #include <roughnessmap_fragment>`)
      .replace("#include <emissivemap_fragment>", `if (far > ${start.toFixed(2)} && far < ${(start * 110).toFixed(1)}) { float beyond = smoothstep(${start.toFixed(2)}, ${(start * 5).toFixed(2)}, far) * smoothstep(${(start * 110).toFixed(1)}, ${(start * 50).toFixed(1)}, far), e = 0.03 + far * 0.0022, l0 = land(p); vec2 dl = vec2(land(p + vec2(e, 0.0)) - l0, land(p + vec2(0.0, e)) - l0) / e;
          normal = normalize(normal - (viewMatrix * vec4(dl.x, 0.0, dl.y, 0.0)).xyz * ${strength.toFixed(2)} * beyond * flatland); }
        #include <emissivemap_fragment>
        { vec3 e = vec3(0.0); ${ember} totalEmissiveRadiance += e; }`);
  };
  return mesh;
}

// the plain things of a place under a black sky: stars, Sun, light, ground, stones
export function barren(ctx, o) {
  const { scene, phone, height } = ctx, sun = o.sun.clone().normalize();
  if (o.stars !== false) scene.add(stars(phone ? 2500 : 4500));
  if (o.sunSize) {
    const blaze = glow(o.blaze ?? 150, [[0, "rgba(255,250,235,0.85)"], [0.1, "rgba(220,232,255,0.3)"], [0.45, "rgba(150,180,255,0.05)"], [1, "rgba(0,0,0,0)"]]);
    blaze.position.copy(sun).multiplyScalar(880);
    scene.add(sunDisc(sun, o.sunSize), blaze);
  }
  scene.add(new THREE.HemisphereLight(...(o.fill ?? [0x8a93a8, 0x46423c, 0.7])));
  const lamp = o.light === 0 ? null : sunLight(scene, sun, o.lightColour ?? 0xfff6ea, o.light ?? 3, phone, o.shadow ?? 26);
  const maps = surfaceMaps(o.maps, (o.half ?? 420) / 1.5, phone ? 512 : 1024), land = ground(height, maps, o.tint, phone, o.half ?? 420);
  if (o.relief) relief(land, o.relief);
  scene.add(land);
  const rock = surfaceMaps({ ...o.maps, base: o.rockBase ?? o.maps.base, stones: 250, pits: 40 }, 1, 512), common = { color: o.rocks, maps: rock, sharp: true, jagged: o.jagged }, many = o.many ?? 1;
  const lie = (group) => {
    if (!o.keepStones) return group;
    const m = new THREE.Matrix4(), at = V(0, 0, 0), q = new THREE.Quaternion(), s = V(1, 1, 1);
    for (const mesh of group.children) for (let i = 0; i < mesh.count; i++) mesh.getMatrixAt(i, m), m.decompose(at, q, s), o.keepStones(at.x, at.z, s.x) || mesh.setMatrixAt(i, m.compose(at, q, s.setScalar(0)));
    return group;
  };
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 800 : 1600) * many), fine: !phone, near: 1.4, far: 30, small: 0.02, big: 0.14, seed: 4 })));
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 150 : 300) * many), near: 7, far: 90, small: 0.12, big: 0.9, seed: 9 })));
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 700 : 1500) * many), near: 40, far: 210, spread: 0.9, small: 0.35, big: o.big ?? 2.8, seed: 15 })));
  return { sun, lamp, land };
}

// a body in the sky, `degrees` across
export const hung = (dir, degrees, far = 1400) => ({ at: dir.clone().normalize().multiplyScalar(far), radius: far * Math.sin((degrees * Math.PI) / 360) });

// a block of lava as it breaks: flat faces and edges, no round boulder
export function broken(seed, detail) {
  const random = rand(seed), shape = new THREE.IcosahedronGeometry(1, detail), at = shape.attributes.position, v = V(0, 0, 0);
  const planes = Array.from({ length: 17 }, () => ({ n: V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), d: 0.52 + random() * 0.42 })), dents = Array.from({ length: 11 }, () => ({ n: V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), d: 0.08 + random() ** 2 * 0.24 }));
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize(); let r = 1.05;
    // (the faces do not meet in knife edges: they are chipped, here more, there less)
    const chip = 0.012 + 0.07 * noise(v.x * 2.3 + seed, v.y * 2.3 + v.z * 1.9); let sum = 0;
    for (const { n, d } of planes) { const k = n.dot(v); if (k > 0.05) sum += Math.exp(-(d / k - 0.5) / chip); }
    if (sum > 0) r = Math.min(r, 0.5 - chip * Math.log(sum));
    for (const { n, d } of dents) { const k = n.distanceTo(v) / d; if (k < 1) r -= 0.55 * d * Math.sqrt(1 - k * k) * (1 - k * 0.3); }
    r = Math.max(0.3, r + (noise(v.x * 5 + seed, v.y * 5 + v.z * 4) - 0.5) * 0.13 + (noise(v.z * 11 - seed, v.x * 11 + v.y * 9) - 0.5) * 0.08 + (noise(v.x * 25 + seed, v.y * 25 - v.z * 21) - 0.5) * 0.045), at.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  return crease(shape, 0.80);
}

// Jupiter as the probe Cassini saw it (the map PIA07782, NASA/JPL/Space Science Institute): a globe a little flattened, darker towards its rim
export function cassiniJupiter(radius, sun) {
  const map = new THREE.TextureLoader().load(new URL("../textures/jupiter.jpg", import.meta.url).href); map.colorSpace = THREE.SRGBColorSpace, map.wrapS = THREE.RepeatWrapping, map.anisotropy = 16;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 100), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uSun: { value: sun }, uTime: { value: 0 } },
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * (normal / vec3(1.0, 0.935, 1.0))); vec4 w = modelMatrix * vec4(position * vec3(1.0, 0.935, 1.0), 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; uniform float uTime; varying vec3 vP, vN, vW;
      void main() {
        vec3 p = normalize(vP), n = normalize(vN), v = normalize(cameraPosition - vW); vec2 uv = vec2(0.432 + atan(p.x, p.z) / 6.28319 + uTime * 0.00002, 0.5 + asin(clamp(p.y, -1.0, 1.0)) / 3.14159); uv.y = clamp(uv.y, 0.055, 0.985); // (beyond that the probe saw nothing)
        vec3 c = texture2D(uMap, uv).rgb, wide = textureLod(uMap, uv, 4.0).rgb; c = max(c + (c - wide) * 0.45, 0.0); // the fine clouds a little clearer
        float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(vec3(grey), c, 1.18) * vec3(1.08, 0.97, 0.80);
        float mu = max(dot(n, v), 0.0), day = dot(n, uSun), lit = smoothstep(-0.05, 0.22, day) * pow(max(day, 0.0) + 0.02, 0.55);
        c *= lit * (0.30 + 0.70 * pow(mu, 0.55)) * 1.25; c += vec3(0.30, 0.24, 0.18) * pow(1.0 - mu, 5.0) * lit * 0.35 + c * vec3(0.25, 0.02, -0.05) * smoothstep(0.35, 0.0, day);
        gl_FragColor = vec4(c, smoothstep(0.0, 0.035, mu));
        #include <colorspace_fragment>
      }`,
    transparent: true,
  }));
  return mesh;
}

// ---- Io: the wall of fire
// The volcano Surt, February 2001. The fissure is thought 2.6 km away and its fountains 1.5 km high; it is drawn at a third of both, so it
// stands in the picture exactly as large. A stone thrown that high needs more than a minute for its way here (1.8 m/s2); shown a little faster.
const LAKE = -1.5, shoreOf = (x) => -21 - (noise(x / 17, 4) - 0.5) * 13 - (noise(x / 5, 9) - 0.5) * 4 - smooth(Math.abs(x), 26, 90) * 22;
const LAND = [-2.4, -12.3]; // where the lander stands: flat ground, well above the lake
export const iofire = {
  id: "iofire", gravity: 1.8, speed: 2.4, reach: 44, edge: -12.5, blocks: [[...LAND, 2.7]], pitch: 0.27, look: V(0, 20, -90),
  turning: true, spots: [[0.5, -9.5, 4], [9.5, -4, 4], [-9.5, -1.5, 4], [1, 8, 3.5]],
  tourShots: [{ x: 0, z: -3, yaw: 0.05, pitch: 0.27, fov: 78 }, { x: 8, z: 3, yaw: -0.2, pitch: 0.46, fov: 74 }, { x: -8, z: 5, yaw: 0.42, pitch: -0.1, fov: 74 }, { x: 0, z: 15, yaw: -0.02, pitch: 0.35, fov: 76 }], still: true, spare: true,
  shots: [{ x: 0, z: 5, yaw: 0, pitch: 0.27 }, { x: 0, z: -3, yaw: 0.05, pitch: 0.27 }, { x: 8, z: 3, yaw: -0.2, pitch: 0.46 }, { x: -8, z: 5, yaw: 0.42, pitch: -0.1 }],
  height: heightOf({ seed: 311, rough: 0.55, bumps: 0, radius: 1821600, shape: (x, z, h) => {
    const s = shoreOf(x) - z, bank = h + noise(x / 9 + 3, z / 9) * 0.5 * smooth(-s, 0, 5) + smooth(z, 60, 260) * noise(x / 60, z / 60) * 26;
    return s <= -2.2 ? bank : bank + (LAKE - bank) * smooth(s, -2.2, 1.6); // down over a broken bank onto the crust of the lake
  } }),
  text: {
    de: { title: "Io: Der Feuervorhang", landing: "Du landest auf Io, der wildesten Vulkanwelt, die wir kennen. Und direkt vor dir reißt der Boden auf.", note: "Nachts etwa −180 °C. Die Lava dort vorn: über 1.200 °C.", jumped: "Etwa 2,5 m hoch: Io zieht kaum stärker als unser Mond.",
      spots: [["Der Feuervorhang", "Im Februar 2001 brach hier der Vulkan Surt aus, einer der stärksten Ausbrüche, die Menschen je beobachtet haben. An einem anderen Vulkan auf Io maß die Sonde Galileo Fontänen von mehr als anderthalb Kilometern Höhe."], ["Jupiter", "Er hängt immer an derselben Stelle am Himmel, fast vierzigmal so breit wie unser Vollmond."], ["Gelber Boden", "Schwefel färbt ihn gelb, orange und rot. Die weißen Flecken sind Schnee, aber aus gefrorenem Schwefeldioxid. Er fällt aus den Wolken der Vulkane."], ["Der Motor", "Jupiter und die Nachbarmonde kneten Io ständig durch. Das heizt sein Inneres auf. Darum gibt es hier rund vierhundert tätige Vulkane."]] },
    en: { title: "Io: the wall of fire", landing: "You touch down on Io, the wildest volcano world we know. Right in front of you the ground rips open.", note: "About −180 °C at night. The lava over there: more than 1,200 °C.", jumped: "About 2.5 m high: Io pulls hardly harder than our Moon.",
      spots: [["The wall of fire", "In February 2001 the volcano Surt erupted here, one of the strongest eruptions people have ever observed. At another volcano on Io the Galileo probe measured fountains more than one and a half kilometres high."], ["Jupiter", "It always hangs at the same place in the sky, almost forty times as wide as our full Moon."], ["Yellow ground", "Sulphur colours it yellow, orange and red. The white patches are snow, but made of frozen sulphur dioxide. It falls from the clouds of the volcanoes."], ["The engine", "Jupiter and the neighbouring moons knead Io all the time. That heats its inside. This is why there are about four hundred active volcanoes here."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet } = ctx, random = rand(77), loud = sounds(quiet), time = { value: 0 }, power = { value: 0 }, wake = { value: 2000 }, crack = { value: -900 }, rise = { value: 0 }, fine = { value: 0.001 }, rift = { value: 0 }, fin = { value: 0 }, hits = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }; // fine: half a point of the picture, as an angle
    const sun = V(-0.72, 0.13, 0.56).normalize(); // just above the ground behind the visitor: the light of the evening, so that the fire can be the lamp
    const WANT = (p, y) => `max(cinders(${p}) * smoothstep(3.5, 7.5, length(${p} - vec2(-8.8, 1.4)) + (many2(${p} * 0.5) - 0.5) * 5.0), smoothstep(5.0, 1.0, ${y} - ${LAKE.toFixed(2)} + (many2(${p} * 0.3) - 0.5) * 4.0) * smoothstep(4.0, -9.0, ${p}.y))`;
    // where on its way the rift comes out of the lake onto dry land: from there on it is a real trench
    const TORN = (() => { let s = 0; while (s < 0.6 && height(-17.2 + 8.2 * s - 2.47 * Math.sin(Math.PI * s), -22 + 24.9 * s + 0.81 * Math.sin(Math.PI * s)) < LAKE + 0.75) s += 0.01; return s; })();
    const cloud = cloudTile(renderer, phone), tiles = nearTiles(renderer, phone), soft = softTile(renderer), place = barren(ctx, {
      sun, sunSize: 0.1, blaze: 60, light: 0, fill: [0x56607a, 0x3a2a18, 0.7], half: 1000, maps: { base: [188, 160, 104], spread: 46, stones: 700, pits: 90, cracks: 0, seed: 313 }, rockBase: [120, 104, 84], rocks: 0x9a9088, jagged: true, many: 0.7,
      keepStones: (x, z, s) => z > shoreOf(x) + 1.2 + s,
      relief: {
        uniforms: { uTime: time, uPower: power, uWake: wake, uRift: rift, uHits: hits, uCrust: { value: tiles.crust }, uCinder: { value: tiles.cinder }, uLava: { value: tiles.lava } }, strength: 1.2, start: 2.2,
        land: `${LAID} vec4 gNear; uniform sampler2D uLava; vec4 gSkin = vec4(0.5); float gCinder = 0.0, gFrost = 0.0;
          uniform float uTime, uPower, uWake; uniform vec4 uHits[4]; ${RIFT(TORN)} vec3 gRift;
          #ifdef TRENCH
            varying vec3 vTrench;
          #endif

          float crust(vec2 p) { return smoothstep(${(LAKE + 0.3).toFixed(2)}, ${(LAKE + 0.04).toFixed(2)}, vLand.y); }
          vec2 adrift(vec2 p) { return p + vec2(uTime * 0.09, uTime * 0.05) + (vec2(many2(p * 0.11), many2(p * 0.11 + 31.0)) - 0.5) * 9.0 + (vec2(many2(p * 0.55 + 3.0), many2(p * 0.55 + 47.0)) - 0.5) * 2.6 + (vec2(many2(p * 2.4), many2(p * 2.4 + 9.0)) - 0.5) * 0.42; }
          float land(vec2 p) {
            if (crust(p) > 0.5) { vec2 q = adrift(p); vec3 c = cells2(q * 0.21); float lip = smoothstep(0.0, 0.05, c.y) * smoothstep(0.24, 0.05, c.y);
              // plates of skin: each a little tilted, their rims curled up where they were pushed together, folds like rope running along the rims
              return smoothstep(0.0, 0.05, c.y) * 0.16 + lip * 0.13 + sin(c.y * 46.0 + soft2(q * 1.3) * 5.0) * 0.022 * smoothstep(0.42, 0.10, c.y) * step(0.35, fract(c.z * 7.0)) + soft2(q * 1.3) * 0.09 + (c.z - 0.5) * 0.3; }
            return many2(p * 0.35) * 0.5 + many2(p * 1.7) * 0.12 + bowls(p, 40.0, 0.35) * 0.6 + abs(many2(p * 0.9 + 20.0) - 0.5) * 0.22;
          }`,
        tone: `float lake = crust(p), a = many2(p * 0.03 + 3.0), b = many2(p * 0.11 + 17.0), d = many2(p * 0.6);
          vec2 gx = dFdx(p) / 4.0, gy = dFdy(p) / 4.0; gNear = near4(p, gx, gy, ${WANT("p", "vLand.y")}, gCinder);
          if (far < 3.5) { vec4 m = textureGrad(uCrust, p * 1.43, gx * 5.72, gy * 5.72); gNear.xy += m.xy * 0.55 * smoothstep(3.5, 1.0, far); gNear.z *= mix(1.0, 0.55 + 0.52 * m.z, smoothstep(3.5, 1.0, far)); }
          vec3 lum = vec3(0.70);
          vec3 soil = mix(vec3(1.0, 0.66, 0.15), vec3(1.0, 0.82, 0.36), smoothstep(0.35, 0.62, b)); soil = mix(soil, vec3(0.8, 0.36, 0.1), smoothstep(0.56, 0.74, a) * 0.8); soil = mix(soil, vec3(0.5, 0.52, 0.28), smoothstep(0.62, 0.75, many2(p * 0.07 + 40.0)) * 0.6);
          float snow = smoothstep(0.57, 0.74, many2(p * 0.16 + 60.0) + (d - 0.5) * 0.45) * flatland; soil = mix(soil, vec3(1.0, 1.0, 0.42), 0.55); soil = mix(soil, vec3(1.15, 1.15, 1.15), snow * 0.92);
          // each grain its own: sulphur is paler where it has crumbled, frost lies in the hollows out of the light, cinders are nearly black with yellow dust
          float dusty = many2(p * 2.3 + 9.0), speck = many2(p * 23.0); soil *= 0.80 + 0.42 * speck; soil = mix(soil, vec3(1.0, 0.88, 0.56), smoothstep(0.56, 0.78, dusty) * 0.5);
          gFrost = max(snow * 0.85, smoothstep(0.44, 0.60, many2(p * 0.55 + 30.0) + (speck - 0.5) * 0.12) * smoothstep(0.075, 0.045, gNear.a) * 0.85 * flatland) * (1.0 - gCinder); soil = mix(soil, vec3(1.45, 1.46, 1.5), gFrost * 0.85);
          soil = mix(soil, mix(vec3(0.082, 0.098, 0.120), vec3(0.62, 0.43, 0.12), smoothstep(0.50, 0.72, dusty * 0.6 + speck * 0.4) * 0.55 * smoothstep(0.5, 0.95, gNear.z)), gCinder); soil *= gNear.z * 1.12;
          float shoreline = smoothstep(9.0, 0.0, vLand.y - ${LAKE.toFixed(2)} + (b - 0.5) * 3.0) * smoothstep(3.0, -16.0, p.y); soil = mix(soil, vec3(0.16, 0.13, 0.12) * gNear.z, shoreline * 0.93);
          if (lake > 0.0) { vec2 o = p + vec2(uTime * 0.09, uTime * 0.05); vec4 k = textureGrad(uLava, o * 0.37, gx * 1.48, gy * 1.48), k2 = textureGrad(uLava, o * 0.093 + 0.3, gx * 0.37, gy * 0.37); gSkin = vec4(k.xy * 0.8 + k2.xy * 0.7, k.z, k2.z); }
          c = mix(lum * soil, vec3(0.017, 0.0175, 0.020) * (0.35 + 0.9 * gSkin.z + 0.5 * gSkin.w) * (0.7 + 0.6 * d), lake);`,
        ember: `float lake = crust(p); { float hold = (1.0 - lake) * smoothstep(90.0, 25.0, far); normal = normalize(normal - (viewMatrix * vec4(gNear.x, 0.0, gNear.y, 0.0)).xyz * hold); roughnessFactor = mix(roughnessFactor, 0.55, gFrost * 0.8 * (1.0 - lake)); }
          if (lake > 0.0) { vec2 q = adrift(p); vec3 c = cells2(q * 0.21), d = cells2(q * 0.83 + 7.0); float by = c.y + (many2(q * 3.4) - 0.5) * 0.030 + (gSkin.w - 0.5) * 0.012, close = smoothstep(75.0, 15.0, far);
            normal = normalize(normal - (viewMatrix * vec4(gSkin.x, 0.0, gSkin.y, 0.0)).xyz * lake * smoothstep(45.0, 8.0, far) * 0.30); roughnessFactor = mix(roughnessFactor, 0.36 + 0.22 * gSkin.w + 0.16 * fract(c.z * 13.0) + 0.10 * smoothstep(20.0, 80.0, far), lake);
            // some rims gape and are white hot, others have closed to a dull red thread; now and then one tears open anew
            float some = many2(p * 0.028 + vec2(0.0, uTime * 0.006) + 90.0), young = smoothstep(0.36, 0.62, some + 0.10 * sin(uTime * 0.17 + c.z * 40.0)), wide = 0.016 + 0.085 * young * many2(q * 0.42 + 23.0) * 1.7 + far * 0.00030;
            float seam = smoothstep(wide * 1.25, wide * 0.25, by) * (0.22 + 0.78 * young), hair = smoothstep(0.045, 0.0, d.y + (many2(q * 6.0) - 0.5) * 0.03) * smoothstep(0.50, 0.70, many2(q * 0.3 + 11.0)) * close * 0.55;
            float open = smoothstep(0.69, 0.74, many2(q * 0.055 + 50.0) + 0.05 * sin(uTime * 0.21 + c.z * 6.0)), stream = smoothstep(0.050, 0.010, abs(many2(vec2(p.x * 0.017, p.y * 0.0055 + uTime * 0.010) + 140.0) - 0.5)) * smoothstep(55.0, 190.0, -p.y);
            // open lava has a skin of its own: dark scales that crack, thinner where it wells up
            float scale_ = smoothstep(0.03, 0.10, d.y + (many2(q * 5.0 - uTime * 0.05) - 0.5) * 0.06) * smoothstep(0.35, 0.62, many2(q * 0.75 - uTime * 0.03 + 5.0));
            float heat = max(max(max(seam, hair), stream * (0.55 + 0.45 * many2(q * 0.5 - uTime * 0.2))), open * (0.95 - 0.72 * scale_)); heat *= 0.80 + 0.34 * many2(q * 1.3 - uTime * 0.10);
            e = mix(vec3(0.45, 0.020, 0.0), vec3(3.3, 0.74, 0.070), smoothstep(0.10, 0.62, heat)) * smoothstep(0.02, 0.30, heat) + vec3(3.6, 2.7, 1.15) * smoothstep(0.62, 1.0, heat);
            // its light on the curled rims beside it
            e += vec3(0.62, 0.105, 0.010) * exp(-max(by - wide, 0.0) * 17.0) * young * (0.25 + 1.0 * gSkin.z) * 0.55;
            // the lake mirrors the wall of fire on its glassy skin
            e += vec3(0.75, 0.2, 0.035) * uPower * smoothstep(40.0, 420.0, -p.y) * smoothstep(900.0, 300.0, abs(p.x)) * 0.26 * (0.35 + 1.3 * smoothstep(0.35, 0.70, many2(q * 0.21 + c.z * 3.0))); e *= lake * (0.05 + 0.95 * smoothstep(uWake - 8.0, uWake + 30.0, -p.y)); }
          // the glowing rift: from the shore towards the visitor, bent and jagged, narrower and narrower. Its light lies on the ground beside it, and the old cracks near it glow too
          if (gRift.z > 0.001 && abs(gRift.x) < 4.0) { float s = gRift.y, w = gRift.z, d = max(0.0, abs(gRift.x) - w), dry = riftDeep(s), breath = 0.82 + 0.18 * sin(uTime * 2.1 + s * 20.0), near_ = exp(-d * mix(1.5, 2.8, s)) * smoothstep(0.0, 0.10, w);
            vec3 melt = mix(vec3(1.7, 0.24, 0.015), vec3(3.7, 1.45, 0.26), smoothstep(0.42, 0.72, many2(vec2(gRift.x * 5.0, s * 95.0 - uTime * 0.16) + many2(p * 6.0) * 1.3)));
            float inside = 0.0;
            #ifdef TRENCH
              inside = smoothstep(0.002, 0.022, vTrench.x); float left_ = max(0.0, vTrench.y * 0.82 - vTrench.x), stream = smoothstep(0.045, 0.010, left_ + (many2(p * 9.0) - 0.5) * 0.05) * step(0.05, vTrench.y);
              // the wall: a rind of yellow sulphur, below it bed upon bed of old lava, rough as it broke
              vec2 q = vec2(s * 26.2 + gRift.x * 0.35, vTrench.x * 1.5 + gRift.x * 0.25); float bed = many2(vec2(vTrench.x * 13.0 + many2(q * 1.5) * 2.0, s * 9.0)), crumb = many2(q * 13.0) * 0.6 + many2(q * 41.0) * 0.4, block = smoothstep(0.42, 0.50, many2(q * vec2(4.0, 6.0) + 60.0)); /* (laid on the wall itself, along it and downwards, so nothing is drawn out) */ vec3 rock = mix(vec3(0.055, 0.050, 0.052), vec3(0.17, 0.105, 0.070), smoothstep(0.42, 0.62, bed)); rock = mix(vec3(0.62, 0.42, 0.13), rock, smoothstep(0.03, 0.11, vTrench.x + (crumb - 0.5) * 0.09)) * (0.25 + 1.2 * crumb) * (0.6 + 0.5 * block);
              diffuseColor.rgb = mix(diffuseColor.rgb, rock, inside); roughnessFactor = mix(roughnessFactor, 0.93, inside);
              vec3 face = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition))); float bump = crumb * 0.050 + block * 0.035; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), g = cross(sy, face) * dFdx(bump) + cross(face, sx) * dFdy(bump); normal = normalize(mix(normal, normalize(face - g * sign(dot(sx, cross(sy, face))) / max(abs(dot(sx, cross(sy, face))), 1e-6)), inside));
              // the stream below, with a dark skin that tears, and its light on the walls: strong at the bottom, weak at the rim
              float skin_ = smoothstep(0.42, 0.50, many2(vec2(gRift.x * 5.5, s * 80.0 - uTime * 0.13) + 31.0 + many2(p * 5.0) * 0.8)); e += melt * mix(1.0, 0.10, skin_ * 0.9) * stream * 1.15 * breath;
              e += rock * vec3(5.6, 1.45, 0.24) * exp(-left_ * 5.0) * inside * (1.0 - stream) * breath;
            #endif
            // on the ground beside it lies its light, and the old cracks near by glow too; out on the lake it is only a bright seam
            e += (diffuseColor.rgb * vec3(2.3, 0.62, 0.12) * near_ * 0.48 + vec3(2.4, 0.42, 0.03) * smoothstep(0.034, 0.012, gNear.a) * smoothstep(0.35, 0.8, near_) * (1.0 - gCinder)) * breath * (1.0 - lake) * (1.0 - inside) + melt * smoothstep(w, w * 0.35, abs(gRift.x)) * (1.0 - dry) * (1.0 - lake); }
          // where a bomb has struck the ground glows on for a while and stays black
          for (int i = 0; i < 4; i++) { vec4 h = uHits[i]; if (h.z <= 0.0 || abs(p.x - h.x) + abs(p.y - h.y) > h.z * 6.0) continue; float d = length(p - h.xy) + (many2(p * 4.0) - 0.5) * h.z * 1.3; if (d > h.z * 3.2) continue; diffuseColor.rgb *= mix(1.0, 0.22, smoothstep(h.z * 1.9, h.z * 0.7, d)); e += (mix(vec3(1.3, 0.12, 0.0), vec3(3.4, 1.3, 0.25), h.w * h.w) * smoothstep(h.z * 1.05, h.z * 0.2, d) + diffuseColor.rgb * vec3(1.6, 0.4, 0.07) * exp(-d * 1.4 / h.z)) * h.w * (0.5 + 0.8 * many2(p * 9.0)); }`,
      },
    });
    // the picture of the old ground is no longer needed for its bumps: they come from the tiles now
    const flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flat.needsUpdate = true, flat.wrapS = flat.wrapT = THREE.RepeatWrapping, flat.repeat.copy(place.land.material.normalMap.repeat), place.land.material.normalMap.dispose(), (place.land.material.normalMap = flat);
    // every little piece throws its shadow away from the fire: a few steps towards the light, does something stand higher there?
    { const before = place.land.material.onBeforeCompile; place.land.material.onBeforeCompile = (shader, gl) => { before(shader, gl), soft.swap(shader);
        // (the picture and the bumps of the old ground are covered altogether: they need not be read)
        shader.fragmentShader = shader.fragmentShader.replace("void main() {", `void main() { gRift = riftAt(vLand.xz);
          #ifdef TRENCH
            if (gRift.z < 0.002 || riftDeep(gRift.y) <= 0.0) discard;
          #else
            if (gRift.z > 0.002 && riftDeep(gRift.y) > 0.0 && abs(gRift.x) < gRift.z * 1.12 + 0.34) discard; // (there the trench is)
          #endif
`).replace(/diffuseColor \*= mix\(untiled\(map, vMapUv\)[\s\S]*?0\.45 \* close \* \(1\.0 - steep\)\);/, "").replace(/vec3 mapN = untiled[\s\S]*?broad \* 0\.4, 0\.0\) \* \(1\.0 - steep\)\);/, "").replace("#include <aomap_fragment>", `{ float far = length(vViewPosition), lit = 1.0; vec2 p = vLand.xz; if (far < 13.0 && crust(p) < 0.5) { vec2 to = normalize(vec2(-0.16, -1.0)), gx = dFdx(p) / 4.0, gy = dFdy(p) / 4.0;
          for (int i = 1; i <= 3; i++) { float s = 0.026 * pow(2.7, float(i) - 0.7); vec2 q = (p + to * s) / 4.0; float h = gCinder > 0.5 ? high1(uCinder, q + 0.37, gx, gy) : high1(uCrust, q, gx, gy); lit = min(lit, 1.0 - smoothstep(0.0, 0.012 + s * 0.06, h - gNear.a - s * 0.22)); }
          reflectedLight.directDiffuse *= mix(1.0, lit, 0.78 * uPower * smoothstep(13.0, 8.0, far)); } reflectedLight.indirectDiffuse *= mix(1.0, clamp(gNear.z, 0.0, 1.0), 0.6); float lk = crust(p); reflectedLight.directSpecular *= mix(1.0, mix(0.26, 0.42, smoothstep(25.0, 140.0, far)), lk); // (the glowing smoke overhead lights the shadows too)
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.50, 0.215, 0.095) * uPower * 0.42 * (0.45 + 0.75 * clamp(gNear.z, 0.0, 1.0)) * (1.0 - lk); }
        #include <aomap_fragment>`); }; }
    // the stones: broken lava, dark, with yellow sulphur and a little frost on what faces the sky
    const blocks = stones(height, { color: 0x9a9088, maps: surfaceMaps({ base: [120, 104, 84], spread: 30, stones: 60, pits: 20, seed: 71 }, 1, 256), jagged: true, count: phone ? 30 : 48, near: 3.6, far: 26, spread: 1.1, small: 0.34, big: 1.5, seed: 23 }), clear = [[0, 0], [0, -3], [0, 5], [0, 15], [8, 3], [-8, 5], ...iofire.spots, [-9.35, 1.75], LAND, ...[0, 1, 2, 3, 4, 5].map((i) => [LAND[0] + Math.sin(i * 1.047) * 1.9, LAND[1] + Math.cos(i * 1.047) * 1.9])];
    { const m = new THREE.Matrix4(), at = V(0, 0, 0), q = new THREE.Quaternion(), k = V(1, 1, 1); for (const mesh of blocks.children) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m), m.decompose(at, q, k); if (at.z < shoreOf(at.x) + 1.2 + k.x || clear.some(([x, z]) => Math.hypot(at.x - x, at.z - z) < 1.7 + k.x)) mesh.setMatrixAt(i, m.compose(at, q, k.setScalar(0))); mesh.castShadow = true; } scene.add(blocks); }
    // a stone that lies where the ground tears open is gone with it: none hangs over the gap
    const fallsIn = (shader) => { Object.assign(shader.uniforms, { uRift: rift, uGrain: { value: filmNoise() }, uCells: { value: cellTexture() } }); shader.vertexShader = shader.vertexShader.replace("void main() {", `${GROUND}\n${RIFT(TORN)}\nvoid main() {`).replace("#include <project_vertex>", "{ vec3 r = riftAt(instanceMatrix[3].xz); if (r.z > 0.002 && riftDeep(r.y) > 0.0 && abs(r.x) < r.z * 1.15 + 0.55 * length(instanceMatrix[0].xyz)) transformed = vec3(0.0); }\n#include <project_vertex>"), soft.swap(shader); };
    let kind = 0; const dressed = new Set();
    scene.traverse((o) => {
      if (!o.isInstancedMesh) return;
      const fine = o.geometry.attributes.position.count; o.geometry.dispose(), (o.geometry = broken(500 + kind++ * 13, kind <= 3 ? 3 : kind <= 6 ? (phone ? 6 : 9) : kind <= 9 ? 2 : phone ? 9 : 13)); if (kind > 6 && kind <= 9) o.castShadow = false; // (farther off than any shadow is drawn)
      if (dressed.has(o.material)) return; dressed.add(o.material);
      const before = o.material.onBeforeCompile;
      o.material.onBeforeCompile = (shader, gl) => {
        before?.(shader, gl), (shader.uniforms.uLava = { value: tiles.lava });
        fallsIn(shader);
        // vFoot: how high above the ground around it, in sizes of the stone (see `stones` in kit.js: it is bedded in by so much)
        shader.vertexShader = shader.vertexShader.replace("void main() {", "varying float vFoot; varying vec3 vOwn; void main() {").replace("#include <project_vertex>", "{ float s = length(instanceMatrix[0].xyz); vFoot = (vRock.y - instanceMatrix[3].y) / s - (s > 0.2 ? 0.36 : 0.2); vOwn = fract(instanceMatrix[3].xyz * vec3(7.3, 3.1, 5.7)); }\n#include <project_vertex>");
        const mapped = /vec3 face = normalize\(cross[\s\S]*?abs\(face\.y\)\);/;
        shader.fragmentShader = shader.fragmentShader.replace("void main() {", `uniform sampler2D uLava; varying float vFoot; varying vec3 vOwn;
          vec4 skin(vec3 p, vec3 by, vec3 face) { vec4 X = texture2D(uLava, p.zy), Y = texture2D(uLava, p.xz), Z = texture2D(uLava, p.xy); vec3 g = vec3(0.0, X.y, X.x) * by.x + vec3(Y.x, 0.0, Y.y) * by.y + vec3(Z.x, Z.y, 0.0) * by.z; return vec4(g - face * dot(g, face), X.z * by.x + Y.z * by.y + Z.z * by.z); }
          void main() {`).replace(mapped, `vec3 face = normalize(cross(dFdx(vRock), dFdy(vRock))), by = pow(abs(face), vec3(5.0)); by /= by.x + by.y + by.z; float away = length(vViewPosition);
          vec4 bark = skin(vRock * 0.80 + vOwn * 3.0, by, face), grain = skin(vRock * 3.1 + vOwn * 7.0, by, face); float close = smoothstep(7.0, 1.5, away), dark = bark.w * mix(1.0, 0.35 + 0.85 * grain.w, close);
          float rust = smoothstep(0.42, 0.75, texture2D(uGrain, vRock.xz * 0.23 + vRock.y * 0.31).r * 0.6 + vOwn.x * 0.4), up = smoothstep(0.30, 0.85, face.y);
          vec3 lava = mix(vec3(0.075, 0.118, 0.180), vec3(0.105, 0.130, 0.165), rust) * (0.75 + 0.6 * vOwn.y); lava *= 0.32 + 1.65 * dark;
          float dusty = texture2D(uGrain, vRock.xz * 0.61 + 0.4).r, foot = smoothstep(0.11, 0.0, vFoot + (dusty - 0.5) * 0.12), sulphur = max(up * smoothstep(0.40, 0.72, dusty * 0.7 + (1.0 - dark) * 0.45) * 0.55, foot * 0.55), rime = up * smoothstep(0.55, 0.80, texture2D(uGrain, vRock.xz * 0.37 + 0.8).r + 0.25 * (dark - 0.5)) * 0.6;
          lava = mix(lava, vec3(0.60, 0.47, 0.15) * (0.45 + 0.65 * dark), sulphur); lava = mix(lava, vec3(0.80, 0.80, 0.80) * (0.5 + 0.55 * dark), rime); lava *= mix(1.0, 0.45, smoothstep(0.10, -0.02, vFoot)); // (dark where it goes into the ground)
          diffuseColor.rgb = lava;`)
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(0.92, 0.50, smoothstep(0.45, 0.95, dark)), 0.90, max(sulphur, rust * 0.6)); // the unweathered breaks have a dull gloss, like slag")
          .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(normal - (viewMatrix * vec4(bark.xyz * 1.15 + grain.xyz * 0.50 * close, 0.0)).xyz);");
      };
    });
    const torn = { glsl: RIFT(TORN), uniforms: { uRift: rift } }, feet = nearNet({ scene, land: place.land, height, phone, tiles, wantGLSL: WANT, swap: soft.swap, rift: torn });
    // two lights: the last of the Sun, cool and weak, and the fire, low in front: it throws the shadows towards the visitor
    const evening = new THREE.DirectionalLight(0xe6e6f4, 1.05); evening.position.copy(sun).multiplyScalar(90), scene.add(evening);
    const blaze = sunLight(scene, V(-0.16, 0.28, -1).normalize(), 0xffb27a, 0, phone, 30); blaze.shadow.normalBias = 0.05;
    // what the fire drives out besides lava: gas full of ash, behind the wall and before it, and white vapour where the lake touches the frost
    const banks = [gasBank({ scene, cloud: cloud.texture, time, power, rise, z: -960, low: LAKE }), gasBank({ scene, cloud: cloud.texture, time, power, rise, z: -640, low: LAKE, front: true, seed: 0.4 })], smoke = puffs({ scene, cloud: cloud.texture, time, power, n: phone ? 90 : 150 });
    const ship = lander(scene, renderer, sun, height, LAND[0], LAND[1], -0.62, 0.74, phone);

    // the fissure: vents along a bent line, bunched, one of them far stronger than the rest. It tears open there first (`start`), then to both sides
    const FAR = -860, TALL = 500, FLY = 24, vents = [[-620, 0.26], [-540, 0.4], [-445, 0.33], [-345, 0.56], [-262, 0.46], [-196, 0.8], [-146, 1.08], [-92, 0.66], [-18, 0.4], [70, 0.56], [150, 0.62], [262, 0.38], [395, 0.48], [560, 0.28]].map(([x, p], i) => ({ x, z: FAR + Math.sin(i * 1.1) * 46 + (random() - 0.5) * 20, p, start: 7 + Math.abs(x + 146) / 130 + random() * 0.9 })), VENTS = vents.length;
    const GLOW = `vec3 hot(float h) { return h > 0.62 ? mix(vec3(3.0, 0.86, 0.09), vec3(4.6, 2.35, 0.62), (h - 0.62) / 0.38) : h > 0.28 ? mix(vec3(1.25, 0.14, 0.010), vec3(3.0, 0.86, 0.09), (h - 0.28) / 0.34) : vec3(1.25, 0.14, 0.010) * h / 0.28; }`;
    const uv_ = vents.map((v) => new THREE.Vector4(v.x, v.z, v.p, random() * 6.28)), share = { uTime: time, uVents: { value: uv_ }, uStart: { value: vents.map((v) => v.start) }, uCrack: crack, uFin: { value: new THREE.Vector2(0, 999) }, uNoise: { value: filmNoise() } };
    const STRONG = `uniform vec2 uFin; uniform float uTime, uCrack; uniform float uStart[${VENTS}]; uniform vec4 uVents[${VENTS}]; float hash1(float n) { return fract(sin(n * 91.7) * 4371.3); } float pulse(float t, float i) { t = t * 0.42 + i * 7.3; float f = fract(t); f = f * f * (3.0 - 2.0 * f); return mix(hash1(floor(t) + i * 31.0), hash1(floor(t) + 1.0 + i * 31.0), f); } float strong(int i) { vec4 v = uVents[i]; return v.z * (1.0 + uFin.x * (i == 9 || i == 10 ? 2.1 : 0.28)) * (0.84 + 0.1 * sin(uTime * 0.23 + v.w) + 0.06 * sin(uTime * 0.61 + v.w * 3.0)); }`;
    // drops and shreds of lava: each is thrown out, flies its own arc and cools on the way, white, yellow, orange, red, dark. They leave in gusts, and
    // none is seen that would have left before its vent was open: so the wall grows as high as the first ones have come
    const n = phone ? 12000 : 30000, quad = new THREE.InstancedBufferGeometry(), own = new Float32Array(n * 4), way = new Float32Array(n * 3), weight = vents.map((v) => v.p ** 1.5), all = weight.reduce((a, b) => a + b);
    quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]);
    const bell = () => (random() + random() + random() + random() - 2) * 0.9;
    for (let i = 0; i < n; i++) { let w = random() * all, k = 0; while (k < VENTS - 1 && (w -= weight[k]) > 0) k++; own.set([k, random(), 1 - random() ** 1.5 * 0.9, random()], i * 4), way.set([bell(), bell(), random() ** 7], i * 3); }
    quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 4)), quad.setAttribute("aWay", new THREE.InstancedBufferAttribute(way, 3)), quad.instanceCount = n;
    const shreds = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: { ...share, uFine: fine }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `${STRONG} attribute vec4 aOwn; attribute vec3 aWay; uniform float uFine; varying float vHeat, vPower; varying vec2 vSide;
        vec3 at(float k, vec4 v, float top) { float out_ = 0.16 + 0.34 * aOwn.w * aOwn.w; return vec3(v.x + aWay.x * top * out_ * k + aWay.y * 11.0, ${LAKE.toFixed(2)} + top * 4.0 * k * (1.0 - k), v.y + aWay.y * top * 0.2 * k); }
        void main() {
          float T = ${FLY.toFixed(1)} * sqrt(aOwn.z), k = fract(aOwn.y + uTime / T), left = uTime - k * T; int i = left > uFin.y && aOwn.w < 0.34 ? (aOwn.w < 0.19 ? 9 : 10) : int(aOwn.x); vec4 v = uVents[i]; // (at the end a third of all drops goes to the two in front of Jupiter)
          float gust = pulse(left, float(i)), top = ${TALL.toFixed(1)} * strong(i) * aOwn.z * (0.72 + 0.4 * gust);
          vec4 a = viewMatrix * vec4(at(k, v, top), 1.0), b = viewMatrix * vec4(at(min(1.0, k + 0.007 + 0.010 * aWay.z + 0.006 * aOwn.w), v, top), 1.0);
          vec2 dir = normalize(b.xy - a.xy + 1e-4); float thin = max(0.42 + 1.9 * aWay.z, uFine * -a.z); vec3 p = mix(a.xyz, b.xyz, position.y); p.xy += vec2(-dir.y, dir.x) * position.x * thin + dir * (position.y - 0.5) * thin * 2.0;
          vHeat = clamp(1.02 - k * (0.80 + 0.5 * aOwn.w) + aWay.z * 0.35, 0.0, 1.0); vSide = vec2(position.x, position.y * 2.0 - 1.0);
          vPower = step(uStart[i], left) * (0.25 + 1.0 * smoothstep(0.15, 0.7, gust)) * smoothstep(1.0, 0.93, k) * (0.55 + aWay.z) * (0.42 + 1.9 * aWay.z) / thin;
          gl_Position = vPower > 0.0 ? projectionMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `varying float vHeat, vPower; varying vec2 vSide; ${GLOW} void main() { gl_FragColor = vec4(hot(vHeat) * exp(-vSide.x * vSide.x * 3.2) * (1.0 - pow(abs(vSide.y), 3.0)) * vPower * 0.44, 1.0); }`,
    }));
    shreds.frustumCulled = false, scene.add(shreds);
    // the body of the wall: jets of torn, clotted lava. A clot is seen at the place it really has on its throw: quick and drawn out below, slow and
    // round at the top, and coming down again beside the jet, already red and dark. Nothing here only shines: what is dark covers what is behind it
    for (const [k, off] of [[0, 14], [1, -40]]) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1560, TALL * 1.9, 1, 1).translate(0, TALL * 0.95 + LAKE, 0), new THREE.ShaderMaterial({
        uniforms: { ...share, uCloud: { value: cloud.texture }, uOwn: { value: k * 13.7 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${STRONG.replace("uniform float uTime, uCrack;", "uniform float uTime, uCrack, uOwn;")} varying vec2 vP; uniform sampler2D uCloud; ${GLOW}
          void main() {
            float x = vP.x + uOwn * 1.6, y = vP.y - (${LAKE.toFixed(2)}), jet = 0.0, fall = 0.0, best = 0.0, much = 0.0, high = 1.0, fallen = 1.0; vec2 c = vec2(0.0), d = vec2(0.0);
            float sway = (texture2D(uCloud, vec2(x, y) / 700.0 + vec2(uOwn, -uTime * 0.02)).g - 0.5);
            for (int i = 0; i < ${VENTS}; i++) { vec4 v = uVents[i]; float top = ${TALL.toFixed(1)} * strong(i) * (0.92 + 0.006 * uOwn), h = y / top, tau = clamp((uTime - uStart[i]) / ${FLY.toFixed(1)}, 0.0, 0.5), front = 4.0 * tau * (1.0 - tau); if (h > 1.0 || h > front) continue;
              float open = smoothstep(front, front * 0.72, h) * smoothstep(0.0, 0.06, tau), slow = sqrt(1.0 - h), gust = pulse(uTime - (1.0 - slow) * 12.0, float(i));
              float dx = (x - v.x - (sin(h * 3.0 + v.w + uOwn) * 9.0 + sway * 60.0) * h) / (7.0 + top * (0.055 * h + 0.060 * h * h)), g = exp(-dx * dx * 1.5) * smoothstep(1.0, 0.62, h) * open * (0.50 + 0.75 * gust);
              float wide = (x - v.x - sway * 46.0) / (18.0 + 0.19 * top * (0.35 + 0.65 * slow)), f = exp(-wide * wide) * smoothstep(1.0, 0.40, h) * open * smoothstep(0.35, 0.5, tau); jet += g; fall += f;
              if (g > best) best = g, high = h, c = vec2(dx * 0.115 + v.w * 0.37, (1.0 - slow) * (0.9 + top / 420.0)); if (f > much) much = f, fallen = h, d = vec2((x - v.x) / 190.0 + v.w * 0.21, (1.0 + slow) * (0.8 + top / 480.0)); }
            if (jet + fall < 0.004 && y > 40.0) discard;
            // two sizes of clots in the jet, veils of falling cinders beside it
            float big = texture2D(uCloud, vec2(c.x, c.y * 0.62 - uTime * 0.105 + uOwn)).r, small = texture2D(uCloud, vec2(c.x * 2.6 + 0.3, c.y * 1.35 - uTime * 0.228)).r, tail = texture2D(uCloud, vec2(d.x, d.y * 0.42 - uTime * 0.064 + uOwn)).r, thread = texture2D(uCloud, vec2(d.x * 3.7, d.y * 0.62 - uTime * 0.094)).b;
            float up = big * 0.58 + small * 0.42, down = tail * 0.5 + thread * 0.5, a = smoothstep(0.92, 1.42, min(1.0, jet) * 0.95 + up * (0.62 + 0.25 * high)), b = smoothstep(0.88, 1.40, min(1.0, fall) * 0.72 + down * 0.78) * (1.0 - a);
            // hottest in the middle of the jet and low down; each clot has a skin that cools first
            float heat = clamp((0.99 - 0.46 * high) * (0.34 + 0.72 * min(1.0, jet)) * (0.48 + 0.72 * up), 0.0, 1.0), ember = clamp(0.44 * (0.30 + 0.95 * down) * (0.35 + 0.65 * fallen) + 0.10 * (1.0 - fallen), 0.0, 1.0) * smoothstep(0.30, 0.62, thread + 0.2 * tail);
            vec3 col = hot(heat) * a * 0.55 + hot(ember) * b * 0.50; float cover = a * 0.80 + b * 0.62;
            // the crack itself, while it tears along the horizon; afterwards the banks of cinders hide it
            float line = smoothstep(uCrack, uCrack - 60.0, vP.x) * smoothstep(720.0, 520.0, abs(vP.x)) * (0.18 + 0.82 * smoothstep(17.0, 9.0, uTime)); col += hot(0.72) * (exp(-y / 3.0) * 0.6 + exp(-y / 13.0) * 0.22) * line;
            col += vec3(0.55, 0.10, 0.010) * min(1.4, jet + fall) * exp(-y / 210.0) * 0.16; // (the air of gas and dust round the jets glows a little)
            gl_FragColor = vec4(col, cover);
          }`,
      }));
      sheet.position.z = FAR + off, sheet.frustumCulled = false, scene.add(sheet);
    }
    // cinders gone cold: black against the glow, they rain down all round the jets
    const soot = new THREE.InstancedBufferGeometry(); soot.setIndex(quad.index); for (const name of ["position", "aOwn", "aWay"]) soot.setAttribute(name, quad.getAttribute(name)); soot.instanceCount = Math.round(n * 0.30);
    const dark = shreds.material.clone(); Object.assign(dark.uniforms, shreds.material.uniforms), (dark.blending = THREE.NormalBlending);
    dark.vertexShader = dark.vertexShader.replace("aOwn.y + uTime / T", "aOwn.y + 0.41 + uTime / T"), (dark.fragmentShader = "varying float vHeat, vPower; varying vec2 vSide; void main() { gl_FragColor = vec4(vec3(0.030, 0.012, 0.008) + vec3(0.55, 0.06, 0.0) * smoothstep(0.45, 0.9, vHeat), min(1.0, vPower * 1.6) * smoothstep(0.62, 0.30, vHeat) * exp(-vSide.x * vSide.x * 2.2) * (1.0 - vSide.y * vSide.y)); }");
    const cinders = new THREE.Mesh(soot, dark); cinders.frustumCulled = false, cinders.renderOrder = 1, scene.add(cinders);
    // the banks they have heaped up: a ragged ridge of cinder cones along the fissure, breached where the lava runs out and down into the lake
    const ridge = new THREE.Mesh(new THREE.PlaneGeometry(1900, 120).translate(0, 60 + LAKE - 1.5, 0), new THREE.ShaderMaterial({
      uniforms: { ...share, uCloud: { value: cloud.texture }, uPower: power, uRise: rise }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `${STRONG} varying vec2 vP; uniform sampler2D uCloud; uniform float uPower, uRise; ${GLOW}
        void main() { float x = vP.x, y = vP.y - (${LAKE.toFixed(2)}), high = 2.2, breach = 0.0, run = 0.0, near_ = 0.0;
          vec3 t = texture2D(uCloud, vec2(x, y * 1.6) / 190.0).rgb, f = texture2D(uCloud, vec2(x, y * 1.6) / 47.0 + 0.4).rgb; float wild = (t.r - 0.5) * 9.0 + (f.r - 0.5) * 4.0;
          for (int i = 0; i < ${VENTS}; i++) { vec4 v = uVents[i]; float d = x - v.x + wild * 0.9, tall = 4.0 + 13.0 * v.z, side = abs(d) / (tall * (2.6 + 1.2 * sin(v.w * 5.0))), cone = tall * (exp(-pow(side, 1.5) * 1.4) - 0.40 * exp(-pow(d / (tall * 0.5), 2.0))); high = max(high, cone); // (a dent in the top: the crater)
            float down = max(tall - y, 0.0), s = d + (t.g - 0.5) * 16.0 + sin(y * 0.35 + v.w) * 2.2, lane = step(0.42, v.z) * exp(-pow(s / (1.5 + 0.34 * down), 2.0)) * (0.35 + 1.1 * f.g); run += lane * step(uStart[i] + 5.0, uTime) * smoothstep(0.0, 9.0, uTime - uStart[i] - 5.0 - down * 0.3); near_ += exp(-abs(d) / (tall * 1.3)) * v.z; }
          high += wild * 0.26; float grown = 0.25 + 0.75 * smoothstep(7.0, 26.0, uTime); high *= grown; float a = smoothstep(high + 0.6, high - 0.6, y) * smoothstep(950.0, 760.0, abs(x)); if (a < 0.01) discard;
          // black rock, a little light of the lake from below, the rim shone through by the fire behind it, the streams themselves
          float flow = texture2D(uCloud, vec2(x / 21.0, y / 60.0 + uTime * 0.045)).r, heat = clamp(run, 0.0, 1.0) * (0.45 + 0.75 * flow);
          vec3 col = vec3(0.030, 0.018, 0.013) * (0.5 + t.r + 0.6 * f.r) * (0.4 + uPower) + vec3(0.30, 0.052, 0.006) * uPower * exp(-y / 9.0) * (0.3 + f.r) + vec3(1.5, 0.30, 0.03) * exp(-(high - y) / 1.6) * min(1.0, near_) * uPower * 0.8;
          col = mix(col, hot(heat * 0.86) * 0.62, smoothstep(0.16, 0.5, heat)) + vec3(0.8, 0.12, 0.01) * run * 0.10; gl_FragColor = vec4(col, a); }`,
    }));
    ridge.position.z = FAR + 62, ridge.frustumCulled = false, ridge.renderOrder = 1.5, scene.add(ridge);
    // above it the gas goes on up into the black, thin and torn; the fire lights it from below, further up it is only just to be seen
    const veil = new THREE.Mesh(new THREE.SphereGeometry(1900, 64, 40, 0, 6.2832, 0, 1.75), new THREE.ShaderMaterial({
      uniforms: { uTime: time, uPower: power, uRise: rise, uCloud: { value: cloud.texture } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uTime, uPower, uRise; varying vec3 vD; uniform sampler2D uCloud;
        void main() {
          vec3 d = normalize(vD); float up = asin(clamp(d.y, -1.0, 1.0)), side = atan(d.x, -d.z) + 0.12; if (uRise <= 0.0 || abs(side) > 1.7) discard;
          vec2 q = vec2(side * 0.40 / (1.0 + up * 0.9), up * 0.34 - uTime * 0.0032); vec2 w = texture2D(uCloud, q * 0.6 + vec2(0.0, uTime * 0.0006)).gb - 0.5; vec3 m = texture2D(uCloud, q + w * 0.10).rgb, k = texture2D(uCloud, q * 2.3 + w * 0.14 + 0.4).rgb;
          float gas = smoothstep(0.30, 0.95, m.g * 0.45 + m.b * 0.25 + k.r * 0.18 + k.b * 0.12) * exp(-pow(side / (0.42 + up * 0.62), 2.0)) * smoothstep(uRise * 1.5, uRise * 1.5 - 0.45, up), low = max(up, 0.0);
          vec3 col = vec3(1.25, 0.34, 0.07) * uPower * (gas * exp(-low * 3.4) * 0.62 + exp(-low * 5.5 - side * side * 0.9) * 0.085) + vec3(0.17, 0.15, 0.14) * gas * exp(-low * 0.9) * 0.30;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
    veil.frustumCulled = false, veil.renderOrder = -1, scene.add(veil);

    const spot = hung(V(Math.sin(0.15) * Math.cos(0.64), Math.sin(0.64), -Math.cos(0.15) * Math.cos(0.64)), 19.3), jupiter = cassiniJupiter(spot.radius, sun);
    jupiter.position.copy(spot.at), jupiter.lookAt(0, 0, 0), jupiter.rotateZ(0.32), jupiter.renderOrder = -2, scene.add(jupiter);

    // snow of sulphur dioxide, and bombs of lava that come down round about
    const flakes = swarm(scene, phone ? 420 : 800, 0.045, 0xfff6e4, { opacity: 0.4 }), fly = Array.from({ length: flakes.at.length / 3 }, () => ({ x: random() * 40 - 20, y: random() * 12, z: random() * 40 - 20, v: 0.12 + random() * 0.2, s: random() * 6.28 }));
    const lump_ = new THREE.IcosahedronGeometry(1, 3), sh = lump_.attributes.position, tip = V(0, 0, 0);
    for (let i = 0; i < sh.count; i++) tip.fromBufferAttribute(sh, i), tip.multiplyScalar(0.7 + noise(tip.x * 2 + 5, tip.y * 2 + tip.z * 1.7) * 0.6), sh.setXYZ(i, tip.x, tip.y * 0.8, tip.z);
    lump_.computeVertexNormals();
    const rock = broken(907, phone ? 6 : 9), bombs = Array.from({ length: 6 }, (_, i) => {
      const heat = { value: 1 }, skin = new THREE.MeshStandardMaterial({ color: 0x191412, roughness: 0.9 });
      skin.onBeforeCompile = (s) => { s.uniforms.uHeat = heat, s.uniforms.uNoise = share.uNoise; s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vO; void main() { vO = position;"); s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vO; uniform float uHeat; ${FILM} void main() {`).replace("#include <emissivemap_fragment>", "float cr = pow(ridge(vO * 2.6 + 4.0), 3.0), h = uHeat * (0.45 + 0.9 * cr); totalEmissiveRadiance += mix(vec3(0.9, 0.06, 0.0), vec3(4.2, 1.7, 0.4), smoothstep(0.35, 1.1, h)) * smoothstep(0.08, 0.6, h);"); };
      const ball = new THREE.Mesh(rock, skin), halo = flare(1, 0xff7a2c, 2.4);
      ball.castShadow = true, scene.add(ball, halo);
      return { ball, halo, heat, wait: 8 + i * 4.5, puffed: 0, t: -1, size: 0.16 + random() * 0.34, from: V(0, 0, 0), to: V(0, 0, 0) };
    });
    const chunk = broken(900, 5), bits = shards({ scene, shape: chunk, height, n: phone ? 36 : 60 }), loose = hoppers({ scene, shape: broken(911, 2), height, material: Object.assign(new THREE.MeshStandardMaterial({ color: 0x4a4644, roughness: 0.95 }), { onBeforeCompile: fallsIn }), random, n: phone ? 60 : 120, clear: (x, z) => z > shoreOf(x) + 1.5 && Math.hypot(x - LAND[0], z - LAND[1]) > 2.4 });
    lump_.dispose();
    const sparks = swarm(scene, 160, 0.09, 0xffa040, { glowing: true, opacity: 1 }), spray = Array.from({ length: 160 }, () => ({ p: V(0, -50, 0), v: V(0, 0, 0), life: 0 }));
    const lamp = new THREE.PointLight(0xff7020, 0, 26, 1.6);
    scene.add(lamp);
    mirror(renderer, scene, 0x140c0c, 0x4a3018, sun, 0.16);
    let flash = 0, first, stage = -1, riftAt = null, finAt = null, steam = 0, blow = 0, breath = 0, struck = 0, seen = 0;
    return {
      bloom: [0.2, 0.55, 0.95],
      update(dt, now, rig) {
        time.value = now;
        const go = (a, b) => { const u = Math.min(1, Math.max(0, (now - a) / (b - a))); return u * u * (3 - 2 * u); }, level = 0.12 * go(4.5, 8) + 0.88 * go(7, 21);
        // the rift opens at the yellow ground, the last outburst comes at the end; who walks alone meets both after a while. A place come back to is in full flow
        first ??= now; if (first > 50) (riftAt ??= -99), (finAt ??= -99);
        if (riftAt === null && (stage === 2 || now > 75)) riftAt = now + 2.5;
        if (finAt === null && (stage === 3 || now > 100)) finAt = now + 2;
        const since = (t, a, b) => (t === null ? 0 : smooth(now - t, a, b)), burst_ = since(finAt, 0, 13), run = riftAt === null ? 0 : now - riftAt; fin.value = burst_, share.uFin.value.set(burst_, finAt === null ? 9999 : finAt), (banks[0].material.uniforms.uFin.value = burst_);
        rift.value = run <= 0 ? 0 : Math.min(1, 0.34 * smooth(run, 0, 0.9) + 0.30 * smooth(run, 1.7, 2.5) + 0.22 * smooth(run, 3.5, 4.2) + 0.14 * smooth(run, 5.2, 6.4)); // (in jerks, as rock tears)
        const flick = 0.86 + 0.09 * Math.sin(now * 1.7) + 0.05 * Math.sin(now * 4.3 + 1) + 0.05 * Math.sin(now * 9.1) * Math.sin(now * 2.3);
        // (before it breaks out the horizon already glows: the lake over there is never quite shut)
        power.value = Math.max(0.17 * (1 - go(5, 9)), level) * flick * (1 + 0.45 * burst_), rise.value = 0.22 + 0.78 * go(9, 34);
        // the light wanders as now this, now that fountain is the strongest: every shadow moves. At the end it comes from the new one, farther to the right
        blaze.position.set(-0.16 + 0.030 * Math.sin(now * 0.6) + 0.010 * Math.sin(now * 2.9) + 0.24 * burst_, 0.28 + 0.010 * Math.sin(now * 1.3) + 0.08 * burst_, -1).normalize().multiplyScalar(90);
        blaze.intensity = 6.6 * power.value;
        // the ground tears open: a glowing line runs along the horizon, then the crust of the lake breaks, nearer and nearer
        crack.value = -760 + 1560 * go(4.2, 8), wake.value = now < 4.8 ? 2000 : 900 * (1 - Math.min(1, (now - 4.8) / 6)) ** 3 - 10;
        const eye = rig.children.find((o) => o.isCamera); if (eye) fine.value = (Math.tan((eye.fov * Math.PI) / 360) / renderer.domElement.height) * 1.5;
        blow *= Math.exp(-dt * 1.6); const tear = run > 0 && run < 9 ? Math.exp(-run * 0.35) * 0.6 : 0, quake = Math.min(1, go(3.6, 5) * (1 - go(9, 19)) + 0.05 * level + blow + tear + 0.75 * since(finAt, -1.5, 1) * (1 - since(finAt, 7, 15)));
        if (eye && !quiet) eye.rotation.z += quake * 0.008 * Math.sin(now * 23) * Math.sin(now * 3.1), (eye.position.y += quake * 0.022 * Math.sin(now * 31 + 1)), (eye.position.x += quake * 0.018 * Math.sin(now * 27));
        loud.hit("burst", now, 7.2, { volume: 1, pitch: 36, long: 6, sharp: 420 });
        loud.hit("rift", riftAt === null ? 0 : run, 0.05, { volume: 0.8, pitch: 48, long: 3.2, sharp: 600 }), loud.hit("last", finAt === null ? 0 : now - finAt, 0.05, { volume: 1, pitch: 34, long: 8, sharp: 380 });
        jupiter.material.uniforms.uTime.value = now * 0.3;
        ship.lamp.visible = now % 1.6 < 0.12, torn.mesh.visible = rift.value > 0, ship.polish(0.25 + 0.75 * power.value);
        bits.step(dt), loose.step(dt, quake), hits.value.forEach((h) => (h.w = Math.max(0, h.w - dt * 0.075)));
        // white vapour: along the shore, and out of the rift where it cuts through the frost
        for (steam += dt * (phone ? 3 : 5.5) * Math.min(1, level * 1.4); steam > 1; steam--) { const x = (random() - 0.5) * 46, z = shoreOf(x) + 0.6 - random() * 2.2; smoke.puff(x, Math.max(LAKE, height(x, z)) - 0.1, z, { up: 0.5 + random() * 0.8, away: [(random() - 0.4) * 0.5, 0.1 + random() * 0.3], life: 5 + random() * 3, size: 1.1 + random() * 1.7, thick: 0.34, own: random() }); }
        if (rift.value > 0 && (seen += dt * (run < 14 ? 7 : 2.2)) > 1) { seen = 0; const s = random() * rift.value, bend = 2.6 * Math.sin(Math.PI * s), x = -17.2 + 8.2 * s - bend * 0.95, z = -22 + 24.9 * s + bend * 0.314; if (z > shoreOf(x)) smoke.puff(x, height(x, z), z, { up: 0.55 + random() * 0.7, away: [(random() - 0.5) * 0.4, (random() - 0.5) * 0.3], life: 3 + random() * 2, size: 0.45 + random() * 0.8 * (1.2 - s), thick: 0.42, own: random() }); }
        flakes.points.material.opacity = 0.4 + 0.5 * burst_; const { x: ex, z: ez } = rig.position; feet.follow(ex, ez);
        fly.forEach((f, i) => { f.y -= f.v * dt; if (f.y < 0) f.y += 12; const w = (v, e) => e + ((((v - e + 20) % 40) + 40) % 40) - 20; flakes.set(i, w(f.x + Math.sin(now * 0.3 + f.s) * 0.4, ex), f.y + height(ex, ez), w(f.z, ez)); });
        flakes.done();
        for (const b of bombs) {
          b.wait -= dt;
          if (b.t < 0 && b.wait < 0) {
            // the first ones fall where one looks; none nearer than eight metres, none on the lander
            const facing = eye && struck < 5 ? Math.PI * 1.5 - eye.rotation.y + (random() - 0.5) * 0.7 : random() * 6.2832; let a = facing, d = struck < 5 ? 8 + random() * 3.5 : 8 + random() * 22; struck++;
            for (let i = 0; i < 12 && Math.hypot(ex + Math.cos(a) * d - LAND[0], ez + Math.sin(a) * d - LAND[1]) < 4.5; i++) (a += 0.22), (d = Math.max(8, d - 0.3));
            b.to.set(ex + Math.cos(a) * d, 0, ez + Math.sin(a) * d), b.to.y = height(b.to.x, b.to.z), b.from.set(b.to.x * 0.4 + (random() - 0.5) * 60, 0, -260), b.t = 0, b.heat.value = 1.15;
          }
          if (b.t < 0) { b.ball.visible = b.halo.visible = b.heat.value > 0 && b.wait > -1 && b.heat.value < 1; if (b.ball.visible) (b.heat.value = Math.max(0.001, b.heat.value - dt * 0.05)), (b.halo.material.opacity = b.heat.value * 0.5); continue; }
          b.t += dt / 6.5;
          const k = Math.min(1, b.t);
          b.ball.position.lerpVectors(b.from, b.to, k), b.ball.position.y = b.to.y + 4 * 70 * k * (1 - k) + (k < 1 ? 0 : -b.size * 0.3);
          b.ball.rotation.set(k * 14, k * 9, 0), b.ball.scale.setScalar(b.size), b.ball.visible = b.halo.visible = true;
          if (b.ball.position.z > -110 && k < 1 && (b.puffed += dt) > (phone ? 0.16 : 0.09)) (b.puffed = 0), smoke.puff(b.ball.position.x, b.ball.position.y, b.ball.position.z, { up: 0.1, life: 2.6, size: b.size * 3.2, ash: 0.75, thick: 0.42, own: random() });
          b.halo.position.copy(b.ball.position), b.halo.scale.setScalar(b.size * 15), b.halo.material.opacity = 1;
          if (k < 1) continue;
          b.t = -1, b.wait = 14 + random() * 16, b.heat.value = 0.99, flash = 1, lamp.position.copy(b.to).y += 0.8;
          { const far = Math.hypot(b.to.x - ex, b.to.z - ez); blow = Math.max(blow, 0.9 * Math.exp(-far / 9)), bits.burst(b.to, b.size, random, 10); hits.value.unshift(hits.value.pop()), hits.value[0].set(b.to.x, b.to.z, b.size * 1.7, 1);
            for (let i = 0; i < (phone ? 5 : 8); i++) { const c = random() * 6.2832; smoke.puff(b.to.x + Math.cos(c) * 0.3, b.to.y, b.to.z + Math.sin(c) * 0.3, { up: 0.5 + random() * 1.1, away: [Math.cos(c) * 0.8, Math.sin(c) * 0.8], life: 3 + random() * 2.5, size: 0.8 + random() * 0.9, ash: i % 3 ? 0.15 : 0.8, thick: 0.6, own: random() }); } }
          loud.hit("bomb" + Math.round(now), now, now, { volume: 0.35, pitch: 60, long: 1.2, sharp: 260 });
          let k2 = 0;
          for (const s of spray) if (s.life <= 0 && k2++ < 46) { const a = random() * 6.2832, r = random() * 2.4; s.p.copy(b.to).y += 0.15; s.v.set(Math.cos(a) * r, 1.2 + random() * 3.2, Math.sin(a) * r), (s.life = 1.6 + random() * 2.2); }
        }
        spray.forEach((s, i) => { if (s.life > 0) { s.life -= dt, s.v.y -= 1.8 * dt, s.p.addScaledVector(s.v, dt); const y = height(s.p.x, s.p.z); if (s.p.y < y) (s.p.y = y + 0.02), s.v.multiplyScalar(0.2); if (s.life <= 0) s.p.y = -90; } sparks.set(i, s.p.x, s.p.y, s.p.z); });
        sparks.done();
        flash *= Math.exp(-dt * 1.1), lamp.intensity = flash * 60;
        loud.rumble(0.05 + 0.26 * level + 0.24 * quake + 0.12 * burst_ + 0.05 * level * Math.sin(now * 0.7), 56 + 26 * quake);
        // hardly any air, so nothing is heard but what comes up through the boots, and one's own breath in the helmet, faster when it is close
        breath = (breath + dt * (0.23 + 0.16 * quake)) % 1; const draw = breath < 0.4 ? Math.sin((breath / 0.4) * Math.PI) : breath < 0.52 ? 0 : Math.sin(((breath - 0.52) / 0.48) * Math.PI) * 0.75; loud.hiss(0.34 * draw * draw, breath < 0.4 ? 1500 : 820);
      },
      telling: (dt, i) => (stage = i),
      dispose: () => (loud.stop(), tiles.dispose(), feet.dispose(), cloud.dispose(), soft.dispose(), ship.dispose()),
    };
  },
};

// ---- Daphnis has a file of its own
export { daphnis } from "./daphnis.js";

// ---- Enceladus too
export { enceladusjets } from "./enceladus.js";
